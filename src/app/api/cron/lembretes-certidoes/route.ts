import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { calcularStatusCertidao, DIAS_ALERTA_VENCENDO } from "@/lib/regularizacao/statusCertidao";
import { sendLembreteCertidao } from "@/lib/notifications/certidoes";

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const limiteJanela = new Date();
  limiteJanela.setDate(limiteJanela.getDate() + DIAS_ALERTA_VENCENDO);

  // Busca certidões vencendo dentro da janela de alerta OU já vencidas,
  // que ainda não receberam lembrete hoje.
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const candidatas = await prisma.certidao.findMany({
    where: {
      dataVencimento: { lt: limiteJanela },
      OR: [{ ultimoLembrete: null }, { ultimoLembrete: { lt: hoje } }],
    },
    include: { user: true },
  });

  const porUsuario = new Map<string, { email: string; certidoes: typeof candidatas }>();
  for (const c of candidatas) {
    if (c.user.status !== "ATIVO") continue; // não notifica usuários anonimizados/inativos
    const status = calcularStatusCertidao(c.dataVencimento);
    if (status !== "VENCENDO" && status !== "VENCIDA") continue;

    const entry = porUsuario.get(c.userId) ?? { email: c.user.email, certidoes: [] };
    entry.certidoes.push(c);
    porUsuario.set(c.userId, entry);
  }

  let notificados = 0;
  for (const [userId, { email, certidoes }] of porUsuario) {
    await sendLembreteCertidao(email, certidoes);

    for (const c of certidoes) {
      await prisma.certidao.update({
        where: { id: c.id },
        data: { ultimoLembrete: new Date(), status: calcularStatusCertidao(c.dataVencimento) },
      });
    }

    await prisma.auditLog.create({
      data: { userId, acao: "lembrete_certidao_enviado", detalhes: { count: certidoes.length } },
    });
    notificados++;
  }

  return NextResponse.json({ ok: true, usuariosNotificados: notificados });
}
