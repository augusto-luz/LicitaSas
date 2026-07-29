export type EditalScraped = {
  orgao: string;
  uf: string;
  modalidade: string;
  objeto: string;
  valorEstimado?: number;
  dataAbertura?: Date;
  linkOriginal: string;
  fonte: string;
  cnaesRelacionados: string[];
};

export interface Scraper {
  fonte: string;
  /** Busca editais novos/atualizados desde a última execução */
  fetchEditais(): Promise<EditalScraped[]>;
}
