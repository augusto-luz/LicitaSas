import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const doze_meses_atras = new Date();
  doze_meses_atras.setMonth(doze_meses_atras.getMonth() - 12);

  const noventa_dias_atras = new Date();
  noventa_dias_atras.setDate(noventa_dias_atras.getDate() - 90);

  // Anonimiza usuários inativos há mais de 12 meses (política de retenção)
  const inativos = await prisma.user.findMany({
    where: { lastActiveAt: { lt: doze_meses_atras }, status: "ATIVO" },
    select: { id: true },
  });

  for (const u of inativos) {
    await prisma.user.update({
      where: { id: u.id },
      data: {
        email: `anonimizado-${u.id}@anonimizado.local`,
        name: null,
        cnpjEnc: null,
        telefoneEnc: null,
        status: "ANONIMIZADO",
      },
    });
  }

  // Remove logs de auditoria com mais de 90 dias
  const { count: logsRemovidos } = await prisma.auditLog.deleteMany({
    where: { createdAt: { lt: noventa_dias_atras } },
  });

  return NextResponse.json({
    ok: true,
    usuariosAnonimizados: inativos.length,
    logsRemovidos,
  });
}
