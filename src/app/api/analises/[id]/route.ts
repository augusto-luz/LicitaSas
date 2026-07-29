import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, isNextResponse } from "@/lib/session";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const analise = await prisma.analise.findUnique({
    where: { id: params.id },
    include: { edital: true },
  });

  if (!analise || analise.userId !== user.id) {
    // Não revela se o id existe mas pertence a outro usuário (evita enumeração)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.json({ data: analise });
}
