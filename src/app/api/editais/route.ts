import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, isNextResponse } from "@/lib/session";
import { editaisFilterSchema } from "@/lib/validation";
import type { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const { searchParams } = new URL(req.url);
  const rawParams = {
    cnaes: searchParams.getAll("cnaes"),
    uf: searchParams.getAll("uf"),
    valorMin: searchParams.get("valorMin") ?? undefined,
    valorMax: searchParams.get("valorMax") ?? undefined,
    orgao: searchParams.get("orgao") ?? undefined,
    page: searchParams.get("page") ?? undefined,
    pageSize: searchParams.get("pageSize") ?? undefined,
  };

  const parsed = editaisFilterSchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { cnaes, uf, valorMin, valorMax, orgao, page, pageSize } = parsed.data;

  // Todas as condições usam o Prisma Client (queries parametrizadas) — nunca raw SQL.
  const where: Prisma.EditalWhereInput = {
    ...(uf?.length ? { uf: { in: uf } } : {}),
    ...(cnaes?.length ? { cnaesRelacionados: { hasSome: cnaes } } : {}),
    ...(orgao ? { orgao: { contains: orgao, mode: "insensitive" } } : {}),
    ...(valorMin || valorMax
      ? {
          valorEstimado: {
            ...(valorMin ? { gte: valorMin } : {}),
            ...(valorMax ? { lte: valorMax } : {}),
          },
        }
      : {}),
  };

  const [total, editais] = await Promise.all([
    prisma.edital.count({ where }),
    prisma.edital.findMany({
      where,
      orderBy: { dataAbertura: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return NextResponse.json({
    data: editais,
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  });
}
