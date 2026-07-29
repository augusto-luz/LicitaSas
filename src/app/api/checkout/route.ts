import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, isNextResponse } from "@/lib/session";
import { stripe, PLANO_PARA_PRICE_ID } from "@/lib/stripe/client";

const checkoutSchema = z.object({
  plano: z.enum(["LITE", "PRO", "PREMIUM"]),
});

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const priceId = PLANO_PARA_PRICE_ID[parsed.data.plano];
  if (!priceId) {
    return NextResponse.json(
      { error: "config_error", message: "Plano não configurado no Stripe (STRIPE_PRICE_*)." },
      { status: 500 }
    );
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser) return NextResponse.json({ error: "not_found" }, { status: 404 });

  // Reaproveita o customer existente no Stripe, se já houver um pagamento anterior
  const pagamentoAnterior = await prisma.pagamento.findFirst({
    where: { userId: user.id, stripeCustomerId: { not: null } },
    orderBy: { createdAt: "desc" },
  });

  const appUrl = process.env.NEXTAUTH_URL || req.nextUrl.origin;

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: pagamentoAnterior?.stripeCustomerId ?? undefined,
    customer_email: pagamentoAnterior?.stripeCustomerId ? undefined : dbUser.email,
    client_reference_id: user.id,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/dashboard?checkout=sucesso`,
    cancel_url: `${appUrl}/precos?checkout=cancelado`,
    subscription_data: {
      metadata: { userId: user.id, plano: parsed.data.plano },
    },
    metadata: { userId: user.id, plano: parsed.data.plano },
  });

  return NextResponse.json({ url: session.url });
}
