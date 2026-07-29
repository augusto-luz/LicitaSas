import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/db";
import { stripe, PRICE_ID_PARA_PLANO } from "@/lib/stripe/client";

// Rotas de webhook precisam do corpo bruto (raw) para validar a assinatura —
// o App Router não faz parsing automático em route handlers, então req.text() já é seguro aqui.
export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "config_error" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err: any) {
    // Assinatura inválida — não confiar no payload, retornar 400 sem processar
    return NextResponse.json({ error: "invalid_signature", message: err?.message }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.client_reference_id || session.metadata?.userId;
      const plano = session.metadata?.plano as "LITE" | "PRO" | "PREMIUM" | undefined;
      if (!userId || !plano) break;

      await prisma.$transaction([
        prisma.user.update({ where: { id: userId }, data: { plano, role: "USER" } }),
        prisma.pagamento.create({
          data: {
            userId,
            stripeCustomerId: session.customer as string,
            stripeSubId: session.subscription as string,
            plano,
            status: "ATIVO",
          },
        }),
        prisma.auditLog.create({
          data: { userId, acao: "assinatura_ativada", detalhes: { plano } },
        }),
      ]);
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata?.userId;
      const priceId = sub.items.data[0]?.price.id;
      const plano = priceId ? PRICE_ID_PARA_PLANO[priceId] : undefined;
      if (!userId) break;

      const statusMap: Record<string, "ATIVO" | "CANCELADO" | "INADIMPLENTE"> = {
        active: "ATIVO",
        trialing: "ATIVO",
        past_due: "INADIMPLENTE",
        unpaid: "INADIMPLENTE",
        canceled: "CANCELADO",
      };
      const status = statusMap[sub.status] ?? "CANCELADO";

      await prisma.pagamento.updateMany({
        where: { stripeSubId: sub.id },
        data: { status, ...(plano ? { plano } : {}) },
      });

      if (status === "ATIVO" && plano) {
        await prisma.user.update({ where: { id: userId }, data: { plano } });
      } else if (status !== "ATIVO") {
        // Assinatura suspensa/cancelada: rebaixa para TRIAL até regularizar
        await prisma.user.update({ where: { id: userId }, data: { plano: "TRIAL" } });
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata?.userId;
      if (!userId) break;

      await prisma.$transaction([
        prisma.pagamento.updateMany({
          where: { stripeSubId: sub.id },
          data: { status: "CANCELADO" },
        }),
        prisma.user.update({ where: { id: userId }, data: { plano: "TRIAL" } }),
        prisma.auditLog.create({
          data: { userId, acao: "assinatura_cancelada" },
        }),
      ]);
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const subId = invoice.subscription as string | null;
      if (!subId) break;

      const pagamento = await prisma.pagamento.findFirst({ where: { stripeSubId: subId } });
      if (pagamento) {
        await prisma.pagamento.update({
          where: { id: pagamento.id },
          data: { status: "INADIMPLENTE" },
        });
        await prisma.auditLog.create({
          data: { userId: pagamento.userId, acao: "pagamento_falhou" },
        });
      }
      break;
    }

    default:
      break; // eventos não tratados são ignorados silenciosamente
  }

  return NextResponse.json({ received: true });
}
