/**
 * Formato estruturado retornado pela análise de IA de um edital.
 * Este é o "contrato" que o prompt do LLM deve seguir — usado tanto
 * para validar a resposta quanto para tipar o que o frontend renderiza.
 */

export type PrazoCritico = {
  descricao: string; // ex: "Prazo para envio de propostas"
  data: string | null; // ISO 8601 se identificável, senão null
  observacao?: string;
};

export type DocumentoExigido = {
  nome: string; // ex: "Certidão Negativa de Débitos Federais"
  categoria: "habilitacao_juridica" | "regularidade_fiscal" | "qualificacao_tecnica" | "qualificacao_economica" | "outros";
  obrigatorio: boolean;
};

export type CriterioDesclassificacao = {
  descricao: string;
  gravidade: "alta" | "media" | "baixa";
};

export type AnaliseEditalResult = {
  resumoObjeto: string; // resumo do objeto da licitação em linguagem simples
  modalidade: string;
  valorEstimado: number | null;
  prazos: PrazoCritico[];
  documentosExigidos: DocumentoExigido[];
  requisitosTecnicos: string[];
  criteriosDesclassificacao: CriterioDesclassificacao[];
  sugestaoPrecoBase: {
    valor: number | null;
    justificativa: string;
  };
  riscos: string[]; // pontos de atenção identificados pela IA
  confiancaExtracao: "alta" | "media" | "baixa"; // o quanto o texto do edital estava completo/legível
};
