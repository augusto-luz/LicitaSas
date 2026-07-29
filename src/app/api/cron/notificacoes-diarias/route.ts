import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEditaisDiarios } from "@/lib/notifications/email";
import { sendWhatsAppEditaisDiarios } from "@/lib/notifications/whatsapp";
import { decryptField } from "@/lib/crypto";

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Busca logs de auditoria pendentes de notificação, agrupa por usuário
  const pendentes = await prisma.auditLog.findMany({
    where: { acao: "edital_match_pendente_notificacao" },
    include: { user: true },
  });

  const porUsuario = new Map<string, { email: string; editalIds: Set<string> }>();
  for (const log of pendentes) {
    if (!log.user) continue;
    const entry = porUsuario.get(log.userId!) ?? { email: log.user.email, editalIds: new Set() };
    const editalId = (log.detalhes as any)?.editalId;
    if (editalId) entry.editalIds.add(editalId);
    porUsuario.set(log.userId!, entry);
  }

  let enviados = 0;
  for (const [userId, { email, editalIds }] of porUsuario) {
    const editais = await prisma.edital.findMany({
      where: { id: { in: Array.from(editalIds) } },
    });
    await sendEditaisDiarios(email, editais);
    enviados++;

    // WhatsApp é best-effort: se falhar (token expirado, template não aprovado, etc.)
    // não deve impedir o e-mail nem quebrar o processamento dos demais usuários.
    try {
      const dbUser = await prisma.user.findUnique({ where: { id: userId } });
      if (dbUser?.notificarWhatsapp && dbUser.telefoneEnc) {
        const telefone = decryptField(dbUser.telefoneEnc);
        await sendWhatsAppEditaisDiarios(telefone, editais.length);
      }
    } catch (err: any) {
      await prisma.auditLog.create({
        data: { userId, acao: "whatsapp_falhou", detalhes: { erro: err?.message } },
      });
    }

    await prisma.auditLog.create({
      data: { userId, acao: "notificacao_diaria_enviada", detalhes: { count: editais.length } },
    });
  }

  // Limpa os logs de "pendente" já processados
  await prisma.auditLog.deleteMany({
    where: { id: { in: pendentes.map((p) => p.id) } },
  });

  return NextResponse.json({ ok: true, usuariosNotificados: enviados });
}
