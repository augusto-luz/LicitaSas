import { z } from "zod";

// CNAE: 7 dígitos numéricos (ex: 6201-5/01 -> normalizamos para "6201501")
const cnaeRegex = /^\d{7}$/;
const ufRegex = /^[A-Z]{2}$/;

export const perfilSchema = z.object({
  name: z.string().trim().min(2).max(120),
  cnpj: z
    .string()
    .trim()
    .regex(/^\d{14}$/, "CNPJ deve conter 14 dígitos numéricos"),
  telefone: z
    .string()
    .trim()
    .regex(/^\d{10,11}$/, "Telefone deve conter DDD + número (10-11 dígitos)"),
  cnaes: z.array(z.string().regex(cnaeRegex)).min(1).max(20),
  regiao: z.array(z.string().regex(ufRegex)).min(1).max(27),
  raioAtuacaoKm: z.number().int().positive().max(5000).optional(),
  porte: z.enum(["MEI", "ME", "EPP", "MEDIO", "GRANDE"]),
  notificarWhatsapp: z.boolean().optional().default(false),
  consentimentoLgpd: z.literal(true, {
    errorMap: () => ({ message: "É necessário aceitar os termos de uso e a política de privacidade" }),
  }),
});

export const editaisFilterSchema = z.object({
  cnaes: z.array(z.string().regex(cnaeRegex)).optional(),
  uf: z.array(z.string().regex(ufRegex)).optional(),
  valorMin: z.coerce.number().nonnegative().optional(),
  valorMax: z.coerce.number().positive().optional(),
  orgao: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(50).default(20),
});

export const favoritoUpdateSchema = z.object({
  editalId: z.string().cuid(),
  status: z.enum(["NOVO", "LIDO", "IGNORADO", "EM_ANALISE", "FAVORITADO"]),
  notas: z.string().trim().max(2000).optional(),
});

export const criarAnaliseSchema = z.object({
  editalId: z.string().cuid().optional(), // se a análise for de um edital já cadastrado
  linkExterno: z.string().url().optional(), // se for um edital fora da base (link direto)
}).refine((d) => d.editalId || d.linkExterno, {
  message: "Informe editalId ou linkExterno (ou envie um arquivo PDF)",
});

export const atualizarItemChecklistSchema = z.object({
  itemChave: z.string().trim().min(1).max(100),
  status: z.enum(["PENDENTE", "EM_ANDAMENTO", "CONCLUIDO", "NAO_APLICAVEL"]),
  notas: z.string().trim().max(1000).optional(),
});

export const certidaoSchema = z.object({
  tipo: z.string().trim().min(2).max(100),
  numeroDocumento: z.string().trim().max(100).optional(),
  dataEmissao: z.string().datetime().optional().or(z.string().date().optional()),
  dataVencimento: z.string().datetime().or(z.string().date()),
});

export type PerfilInput = z.infer<typeof perfilSchema>;
export type CriarAnaliseInput = z.infer<typeof criarAnaliseSchema>;
export type AtualizarItemChecklistInput = z.infer<typeof atualizarItemChecklistSchema>;
export type CertidaoInput = z.infer<typeof certidaoSchema>;
export type EditaisFilterInput = z.infer<typeof editaisFilterSchema>;
export type FavoritoUpdateInput = z.infer<typeof favoritoUpdateSchema>;
