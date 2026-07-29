import type { Scraper, EditalScraped } from "./types";

/**
 * Scraper do ComprasNet / PNCP (Portal Nacional de Contratações Públicas).
 *
 * IMPORTANTE: o governo federal disponibiliza a API pública e oficial do
 * PNCP (Lei 14.133/2021) para consulta de licitações — é a via recomendada
 * em vez de HTML scraping do ComprasNet legado, que muda de layout com
 * frequência e pode bloquear acessos automatizados.
 * Doc oficial: https://pncp.gov.br/api/consulta/swagger-ui/index.html
 *
 * Ajuste os endpoints/parâmetros abaixo conforme a versão atual da API
 * antes de rodar em produção — confirme sempre no swagger oficial.
 */

const PNCP_BASE_URL = "https://pncp.gov.br/api/consulta/v1";

export const comprasnetScraper: Scraper = {
  fonte: "comprasnet_pncp",

  async fetchEditais(): Promise<EditalScraped[]> {
    const dataInicial = formatDate(new Date(Date.now() - 24 * 60 * 60 * 1000)); // últimas 24h
    const dataFinal = formatDate(new Date());

    const url = new URL(`${PNCP_BASE_URL}/contratacoes/publicacao`);
    url.searchParams.set("dataInicial", dataInicial);
    url.searchParams.set("dataFinal", dataFinal);
    url.searchParams.set("codigoModalidadeContratacao", "6"); // pregão eletrônico (ajustar conforme necessidade)
    url.searchParams.set("pagina", "1");

    const res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      // Timeout defensivo - evita travar o cron por indisponibilidade da API
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      throw new Error(`Falha ao consultar PNCP: ${res.status} ${res.statusText}`);
    }

    const json = await res.json();
    const registros: any[] = json?.data ?? json?.content ?? [];

    return registros.map((r) => mapRegistroToEdital(r)).filter((e): e is EditalScraped => e !== null);
  },
};

function mapRegistroToEdital(r: any): EditalScraped | null {
  // Mapeamento defensivo - a estrutura exata do payload deve ser validada
  // contra a resposta real da API (nomes de campo podem variar por versão).
  try {
    return {
      orgao: r.orgaoEntidade?.razaoSocial ?? "Não informado",
      uf: r.unidadeOrgao?.ufSigla ?? "",
      modalidade: r.modalidadeNome ?? "",
      objeto: r.objetoCompra ?? "",
      valorEstimado: r.valorTotalEstimado ? Number(r.valorTotalEstimado) : undefined,
      dataAbertura: r.dataAberturaProposta ? new Date(r.dataAberturaProposta) : undefined,
      linkOriginal:
        r.linkSistemaOrigem ??
        `https://pncp.gov.br/app/editais/${r.numeroControlePNCP ?? r.id}`,
      fonte: "comprasnet_pncp",
      cnaesRelacionados: [], // CNAEs geralmente não vêm no payload básico; extrair do objeto/anexo se necessário
    };
  } catch {
    return null; // registro malformado - ignora em vez de quebrar o lote inteiro
  }
}

function formatDate(d: Date): string {
  // formato exigido pela API: AAAAMMDD
  return d.toISOString().slice(0, 10).replace(/-/g, "");
}
