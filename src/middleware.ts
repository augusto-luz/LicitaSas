import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import {
  publicLimiter,
  authenticatedLimiter,
  rateLimitHeaders,
} from "@/lib/rateLimit";

export const config = {
  matcher: ["/api/:path*"],
};

function getClientIp(req: NextRequest): string {
  // Vercel injeta x-forwarded-for; fallback para um valor fixo em dev local
  const xff = req.headers.get("x-forwarded-for");
  return xff ? xff.split(",")[0].trim() : "127.0.0.1";
}

export async function middleware(req: NextRequest) {
  // Rotas de cron/webhook usam seus próprios segredos, não o rate limiter genérico
  if (
    req.nextUrl.pathname.startsWith("/api/cron") ||
    req.nextUrl.pathname.startsWith("/api/webhooks")
  ) {
    return NextResponse.next();
  }

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const ip = getClientIp(req);

  const identifier = token?.sub ? `user:${token.sub}` : `ip:${ip}`;
  const limiter = token?.sub ? authenticatedLimiter : publicLimiter;

  const result = await limiter.limit(identifier);
  const headers = rateLimitHeaders(result);

  if (!result.success) {
    return NextResponse.json(
      {
        error: "rate_limited",
        message:
          "Você excedeu o limite de requisições. Tente novamente em instantes.",
        retryAfter: result.reset,
      },
      { status: 429, headers }
    );
  }

  const response = NextResponse.next();
  Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
  return response;
}
