import type { StatusCertidao } from "@prisma/client";

const DIAS_ALERTA_VENCENDO = 15;

export function calcularStatusCertidao(dataVencimento: Date): StatusCertidao {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const vencimento = new Date(dataVencimento);
  vencimento.setHours(0, 0, 0, 0);

  const diffDias = Math.ceil((vencimento.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDias < 0) return "VENCIDA";
  if (diffDias <= DIAS_ALERTA_VENCENDO) return "VENCENDO";
  return "VALIDA";
}

export { DIAS_ALERTA_VENCENDO };
