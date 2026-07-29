import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, isNextResponse } from "@/lib/session";
import { certidaoSchema } from "@/lib/validation";
import { calcularStatusCertidao } from "@/lib/regularizacao/statusCertidao";

async function assertOwnership(userId: string, id: string) {
  const certidao = await prisma.certidao.findUnique({ where: { id } });
  if (!certidao || certidao.userId !== userId) return null;
  return certidao;
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const existente = await assertOwnership(user.id, params.id);
  if (!existente) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = certidaoSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { tipo, numeroDocumento, dataEmissao, dataVencimento } = parsed.data;
  const novoVencimento = dataVencimento ? new Date(dataVencimento) : existente.dataVencimento;

  const certidao = await prisma.certidao.update({
    where: { id: params.id },
    data: {
      tipo: tipo ?? existente.tipo,
      numeroDocumento: numeroDocumento ?? existente.numeroDocumento,
      dataEmissao: dataEmissao ? new Date(dataEmissao) : existente.dataEmissao,
      dataVencimento: novoVencimento,
      status: calcularStatusCertidao(novoVencimento),
      ultimoLembrete: null, // renovação reinicia o ciclo de lembretes
    },
  });

  return NextResponse.json({ data: certidao });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const existente = await assertOwnership(user.id, params.id);
  if (!existente) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  await prisma.certidao.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
