import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, isNextResponse } from "@/lib/session";

/**
 * Exclusão de conta solicitada pelo usuário (LGPD art. 18).
 * Remove dados pessoais e relacionamentos; mantém apenas um registro
 * mínimo de auditoria anonimizado para fins legais/fiscais, se necessário.
 */
export async function POST() {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  await prisma.$transaction(async (tx) => {
    await tx.editalFavorito.deleteMany({ where: { userId: user.id } });
    await tx.analise.deleteMany({ where: { userId: user.id } });
    await tx.sessaoRefresh.deleteMany({ where: { userId: user.id } });
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.account.deleteMany({ where: { userId: user.id } });

    await tx.user.update({
      where: { id: user.id },
      data: {
        email: `deleted-${user.id}@anonimizado.local`,
        name: null,
        cnpjEnc: null,
        telefoneEnc: null,
        cnaes: [],
        regiao: [],
        status: "ANONIMIZADO",
      },
    });

    await tx.auditLog.create({
      data: { userId: user.id, acao: "conta_excluida_pelo_usuario" },
    });
  });

  return NextResponse.json({ ok: true, message: "Conta e dados pessoais removidos com sucesso." });
}
