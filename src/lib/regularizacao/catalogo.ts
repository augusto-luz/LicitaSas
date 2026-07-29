export type ItemCatalogo = {
  chave: string; // chave estável, usada para persistir progresso no banco
  titulo: string;
  descricao: string;
  categoria: "cadastro" | "fiscal" | "trabalhista" | "juridico" | "tecnico";
  linkOficial?: string;
  aplicavelPorte?: Array<"MEI" | "ME" | "EPP" | "MEDIO" | "GRANDE">; // se omitido, aplica a todos
  ordem: number;
};

/**
 * Catálogo estático dos passos de regularização para participar de
 * licitações públicas no Brasil. A lista completa de exigências varia por
 * órgão/edital — este catálogo cobre os itens mais recorrentes (Lei
 * 14.133/2021 e praxe de mercado) e serve de guia geral, não substitui a
 * leitura do edital específico.
 */
export const CATALOGO_REGULARIZACAO: ItemCatalogo[] = [
  {
    chave: "sicaf_cadastro",
    titulo: "Cadastro no SICAF",
    descricao:
      "Cadastro no Sistema de Cadastramento Unificado de Fornecedores — pré-requisito para a maioria das licitações federais.",
    categoria: "cadastro",
    linkOficial: "https://www.gov.br/compras/pt-br/sicaf",
    ordem: 1,
  },
  {
    chave: "sicaf_nivel_habilitacao",
    titulo: "Completar níveis de habilitação do SICAF",
    descricao:
      "Preencher os níveis de credenciamento, habilitação jurídica, regularidade fiscal e qualificação econômico-financeira dentro do próprio SICAF.",
    categoria: "cadastro",
    ordem: 2,
  },
  {
    chave: "cnd_federal",
    titulo: "Certidão Negativa de Débitos Federais (Receita Federal/PGFN)",
    descricao: "Comprova regularidade com tributos federais e dívida ativa da União.",
    categoria: "fiscal",
    linkOficial: "https://solucoes.receita.fazenda.gov.br/servicos/certidaointernet",
    ordem: 3,
  },
  {
    chave: "cnd_fgts",
    titulo: "Certificado de Regularidade do FGTS (CRF)",
    descricao: "Emitido pela Caixa Econômica Federal, comprova regularidade com o FGTS.",
    categoria: "fiscal",
    linkOficial: "https://consulta-crf.caixa.gov.br",
    ordem: 4,
  },
  {
    chave: "cndt_trabalhista",
    titulo: "Certidão Negativa de Débitos Trabalhistas (CNDT)",
    descricao: "Emitida pelo TST, comprova ausência de débitos trabalhistas.",
    categoria: "trabalhista",
    linkOficial: "https://www.tst.jus.br/certidao",
    ordem: 5,
  },
  {
    chave: "cnd_estadual",
    titulo: "Certidão Negativa de Débitos Estaduais",
    descricao: "Regularidade fiscal junto à Secretaria da Fazenda do estado onde a empresa está sediada.",
    categoria: "fiscal",
    ordem: 6,
  },
  {
    chave: "cnd_municipal",
    titulo: "Certidão Negativa de Débitos Municipais",
    descricao: "Regularidade fiscal junto à prefeitura do município da sede da empresa.",
    categoria: "fiscal",
    ordem: 7,
  },
  {
    chave: "contrato_social",
    titulo: "Contrato social / estatuto atualizado",
    descricao: "Documento societário consolidado, com as últimas alterações registradas na Junta Comercial.",
    categoria: "juridico",
    ordem: 8,
  },
  {
    chave: "balanco_patrimonial",
    titulo: "Balanço patrimonial do último exercício",
    descricao: "Exigido para comprovação de qualificação econômico-financeira em licitações de maior valor.",
    categoria: "juridico",
    aplicavelPorte: ["EPP", "MEDIO", "GRANDE"],
    ordem: 9,
  },
  {
    chave: "declaracao_me_epp",
    titulo: "Declaração de enquadramento como ME/EPP",
    descricao: "Necessária para usufruir dos benefícios da Lei Complementar 123/2006 em licitações.",
    categoria: "juridico",
    aplicavelPorte: ["MEI", "ME", "EPP"],
    ordem: 10,
  },
  {
    chave: "atestado_capacidade_tecnica",
    titulo: "Atestado(s) de capacidade técnica",
    descricao:
      "Documentos de clientes anteriores comprovando experiência compatível com o objeto das licitações de interesse.",
    categoria: "tecnico",
    ordem: 11,
  },
  {
    chave: "certificado_digital",
    titulo: "Certificado digital e-CNPJ (A1 ou A3)",
    descricao: "Necessário para assinatura de propostas e documentos em plataformas eletrônicas de licitação.",
    categoria: "cadastro",
    ordem: 12,
  },
];

export function catalogoParaPerfil(porte?: string | null): ItemCatalogo[] {
  return CATALOGO_REGULARIZACAO.filter(
    (item) => !item.aplicavelPorte || (porte && item.aplicavelPorte.includes(porte as any))
  ).sort((a, b) => a.ordem - b.ordem);
}
