import OpenAI from "openai";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompts";
import type { AnaliseEditalResult } from "./types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Preços aproximados do GPT-4o-mini (USD por 1M tokens) - ajustar conforme tabela vigente da OpenAI
const PRICE_INPUT_PER_1M = 0.15;
const PRICE_OUTPUT_PER_1M = 0.6;

export async function analisarEditalComIA(
  editalTexto: string
): Promise<{ resultado: AnaliseEditalResult; custoUsd: number }> {
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    temperature: 0.2,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(editalTexto) },
    ],
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) throw new Error("Resposta vazia da IA");

  let resultado: AnaliseEditalResult;
  try {
    resultado = JSON.parse(raw);
  } catch {
    throw new Error("Falha ao interpretar resposta da IA (JSON inválido)");
  }

  const usage = completion.usage;
  const custoUsd = usage
    ? (usage.prompt_tokens / 1_000_000) * PRICE_INPUT_PER_1M +
      (usage.completion_tokens / 1_000_000) * PRICE_OUTPUT_PER_1M
    : 0;

  return { resultado, custoUsd };
}
