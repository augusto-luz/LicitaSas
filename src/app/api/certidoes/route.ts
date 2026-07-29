import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, isNextResponse } from "@/lib/session";
import { certidaoSchema } from "@/lib/validation";
import { calcularStatusCertidao } from "@/lib/regularizacao/statusCertidao";

export async function GET() {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const certidoes = await prisma.certidao.findMany({
    where: { userId: user.id },
    orderBy: { dataVencimento: "asc" },
  });

  // Recalcula o status na leitura (garante que "VENCENDO"/"VENCIDA" reflitam a data atual,
  // mesmo entre execuções do cron de lembretes)
  const comStatusAtualizado = certidoes.map((c) => ({
    ...c,
    status: calcularStatusCertidao(c.dataVencimento),
  }));

  return NextResponse.json({ data: comStatusAtualizado });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const body = await req.json().catch(() => null);
  const parsed = certidaoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { tipo, numeroDocumento, dataEmissao, dataVencimento } = parsed.data;
  const vencimento = new Date(dataVencimento);

  const certidao = await prisma.certidao.create({
    data: {
      userId: user.id,
      tipo,
      numeroDocumento,
      dataEmissao: dataEmissao ? new Date(dataEmissao) : undefined,
      dataVencimento: vencimento,
      status: calcularStatusCertidao(vencimento),
    },
  });

  await prisma.auditLog.create({
    data: { userId: user.id, acao: "certidao_cadastrada", detalhes: { certidaoId: certidao.id, tipo } },
  });

  return NextResponse.json({ data: certidao }, { status: 201 });
}
