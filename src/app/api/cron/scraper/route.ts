import { NextRequest, NextResponse } from "next/server";
import { runAllScrapers } from "@/lib/scraper";

export const maxDuration = 60; // segundos - ajustar conforme plano Vercel

export async function GET(req: NextRequest) {
  // Vercel Cron envia o header "Authorization: Bearer <CRON_SECRET>"
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const results = await runAllScrapers();
  return NextResponse.json({ ok: true, results, executedAt: new Date().toISOString() });
}
