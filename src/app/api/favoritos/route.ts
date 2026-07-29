import { NextRequest, NextResponse } from "next/server";
import DOMPurify from "isomorphic-dompurify";
import { prisma } from "@/lib/db";
import { requireUser, isNextResponse } from "@/lib/session";
import { favoritoUpdateSchema } from "@/lib/validation";

export async function GET() {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const favoritos = await prisma.editalFavorito.findMany({
    where: { userId: user.id },
    include: { edital: true },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ data: favoritos });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const body = await req.json().catch(() => null);
  const parsed = favoritoUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { editalId, status, notas } = parsed.data;
  const cleanNotas = notas ? DOMPurify.sanitize(notas, { ALLOWED_TAGS: [] }) : undefined;

  const favorito = await prisma.editalFavorito.upsert({
    where: { userId_editalId: { userId: user.id, editalId } },
    update: { status, notas: cleanNotas },
    create: { userId: user.id, editalId, status, notas: cleanNotas },
  });

  return NextResponse.json({ data: favorito });
}
