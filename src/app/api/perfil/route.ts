import { NextRequest, NextResponse } from "next/server";
import DOMPurify from "isomorphic-dompurify";
import { prisma } from "@/lib/db";
import { requireUser, isNextResponse } from "@/lib/session";
import { perfilSchema } from "@/lib/validation";
import { encryptField, decryptField } from "@/lib/crypto";

export async function GET() {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.json({
    name: dbUser.name,
    email: dbUser.email,
    cnpj: dbUser.cnpjEnc ? decryptField(dbUser.cnpjEnc) : null,
    telefone: dbUser.telefoneEnc ? decryptField(dbUser.telefoneEnc) : null,
    cnaes: dbUser.cnaes,
    regiao: dbUser.regiao,
    raioAtuacaoKm: dbUser.raioAtuacaoKm,
    porte: dbUser.porte,
    notificarWhatsapp: dbUser.notificarWhatsapp,
    plano: dbUser.plano,
  });
}

export async function PUT(req: NextRequest) {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const body = await req.json().catch(() => null);
  const parsed = perfilSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  // Sanitização defensiva de campos de texto livre (nome), mesmo já validados pelo Zod
  const cleanName = DOMPurify.sanitize(data.name, { ALLOWED_TAGS: [] });

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: cleanName,
      cnpjEnc: encryptField(data.cnpj),
      telefoneEnc: encryptField(data.telefone),
      cnaes: data.cnaes,
      regiao: data.regiao,
      raioAtuacaoKm: data.raioAtuacaoKm,
      porte: data.porte,
      notificarWhatsapp: data.notificarWhatsapp,
      consentimentoLgpd: true,
      consentimentoData: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: { userId: user.id, acao: "perfil_atualizado" },
  });

  return NextResponse.json({ ok: true });
}
