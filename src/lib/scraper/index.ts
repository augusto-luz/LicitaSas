import { prisma } from "@/lib/db";
import { scraperLimiter } from "@/lib/rateLimit";
import { comprasnetScraper } from "./comprasnet";
import type { Scraper } from "./types";

// Registre aqui novos scrapers (Diários Oficiais estaduais, etc.)
const scrapers: Scraper[] = [comprasnetScraper];

export async function runAllScrapers() {
  const results: Record<string, { inseridos: number; erro?: string }> = {};

  for (const scraper of scrapers) {
    // Respeita o limite de 1 requisição a cada 30s por fonte, mesmo entre
    // execuções do cron, para evitar bloqueio dos portais.
    const { success } = await scraperLimiter.limit(`scraper:${scraper.fonte}`);
    if (!success) {
      results[scraper.fonte] = { inseridos: 0, erro: "rate_limited_local" };
      continue;
    }

    try {
      const editais = await scraper.fetchEditais();
      let inseridos = 0;

      for (const e of editais) {
        // Deduplicação por link_original (upsert idempotente)
        const result = await prisma.edital.upsert({
          where: { linkOriginal: e.linkOriginal },
          update: {
            objeto: e.objeto,
            valorEstimado: e.valorEstimado,
            dataAbertura: e.dataAbertura,
          },
          create: {
            orgao: e.orgao,
            uf: e.uf,
            modalidade: e.modalidade,
            objeto: e.objeto,
            valorEstimado: e.valorEstimado,
            dataAbertura: e.dataAbertura,
            linkOriginal: e.linkOriginal,
            fonte: e.fonte,
            cnaesRelacionados: e.cnaesRelacionados,
          },
        });
        inseridos++;
        await notifyMatchingUsers(result.id, result.cnaesRelacionados, result.uf);
      }

      results[scraper.fonte] = { inseridos };
    } catch (err: any) {
      results[scraper.fonte] = { inseridos: 0, erro: err?.message ?? "erro_desconhecido" };
    }
  }

  return results;
}

/** Dispara notificação (fila) para usuários cujos CNAEs/regiões batem com o edital novo */
async function notifyMatchingUsers(editalId: string, cnaes: string[], uf: string) {
  if (cnaes.length === 0) return; // sem CNAE mapeado ainda, não há como casar por CNAE

  const usuarios = await prisma.user.findMany({
    where: {
      status: "ATIVO",
      cnaes: { hasSome: cnaes },
      regiao: { has: uf },
    },
    select: { id: true, email: true },
  });

  if (usuarios.length === 0) return;

  // A fila real de envio (e-mail/WhatsApp) roda separadamente em lote diário
  // (ver src/lib/notifications) para não estourar rate limits de provedores.
  await prisma.auditLog.createMany({
    data: usuarios.map((u) => ({
      userId: u.id,
      acao: "edital_match_pendente_notificacao",
      detalhes: { editalId },
    })),
  });
}
