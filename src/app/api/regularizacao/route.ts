import { NextRequest, NextResponse } from "next/server";
import DOMPurify from "isomorphic-dompurify";
import { prisma } from "@/lib/db";
import { requireUser, isNextResponse } from "@/lib/session";
import { catalogoParaPerfil } from "@/lib/regularizacao/catalogo";
import { atualizarItemChecklistSchema } from "@/lib/validation";

export async function GET() {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  const catalogo = catalogoParaPerfil(dbUser?.porte);

  const progresso = await prisma.itemChecklistRegularizacao.findMany({
    where: { userId: user.id },
  });
  const progressoPorChave = new Map(progresso.map((p) => [p.itemChave, p]));

  const itens = catalogo.map((item) => ({
    ...item,
    status: progressoPorChave.get(item.chave)?.status ?? "PENDENTE",
    notas: progressoPorChave.get(item.chave)?.notas ?? null,
    concluidoEm: progressoPorChave.get(item.chave)?.concluidoEm ?? null,
  }));

  const total = itens.length;
  const concluidos = itens.filter((i) => i.status === "CONCLUIDO" || i.status === "NAO_APLICAVEL").length;

  return NextResponse.json({
    data: itens,
    progresso: { concluidos, total, percentual: total > 0 ? Math.round((concluidos / total) * 100) : 0 },
  });
}

export async function PUT(req: NextRequest) {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const body = await req.json().catch(() => null);
  const parsed = atualizarItemChecklistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { itemChave, status, notas } = parsed.data;
  const cleanNotas = notas ? DOMPurify.sanitize(notas, { ALLOWED_TAGS: [] }) : undefined;

  const item = await prisma.itemChecklistRegularizacao.upsert({
    where: { userId_itemChave: { userId: user.id, itemChave } },
    update: {
      status,
      notas: cleanNotas,
      concluidoEm: status === "CONCLUIDO" ? new Date() : null,
    },
    create: {
      userId: user.id,
      itemChave,
      status,
      notas: cleanNotas,
      concluidoEm: status === "CONCLUIDO" ? new Date() : null,
    },
  });

  return NextResponse.json({ data: item });
}
