import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextResponse } from "next/server";

export type SessionUser = {
  id: string;
  email: string;
  role: "ADMIN" | "USER" | "TRIAL";
  plano: "LITE" | "PRO" | "PREMIUM" | "TRIAL";
};

/** Retorna o usuário autenticado ou lança uma resposta 401 padronizada */
export async function requireUser(): Promise<SessionUser | NextResponse> {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { error: "unauthorized", message: "Autenticação necessária." },
      { status: 401 }
    );
  }
  return session.user as unknown as SessionUser;
}

export function requireRole(user: SessionUser, roles: SessionUser["role"][]): NextResponse | null {
  if (!roles.includes(user.role)) {
    return NextResponse.json(
      { error: "forbidden", message: "Você não tem permissão para esta ação." },
      { status: 403 }
    );
  }
  return null;
}

export function isNextResponse(x: unknown): x is NextResponse {
  return x instanceof NextResponse;
}
