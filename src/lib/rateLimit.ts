import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || "",
  token: process.env.UPSTASH_REDIS_REST_TOKEN || "",
});

// --- Limites conforme especificação ---

// API pública (não autenticada): 10 req/min por IP
export const publicLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "1 m"),
  prefix: "rl:public",
  analytics: true,
});

// API autenticada: 60 req/min por usuário
export const authenticatedLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(60, "1 m"),
  prefix: "rl:auth",
  analytics: true,
});

// Scraping por fonte: 1 requisição a cada 30s
export const scraperLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(1, "30 s"),
  prefix: "rl:scraper",
  analytics: true,
});

// Análise com IA: varia por plano
const analiseLimiters = {
  LITE: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "1 h"),
    prefix: "rl:analise:lite",
  }),
  PRO: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(20, "1 h"),
    prefix: "rl:analise:pro",
  }),
  PREMIUM: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(50, "1 h"),
    prefix: "rl:analise:premium",
  }),
};

export function getAnaliseLimiter(plano: "LITE" | "PRO" | "PREMIUM") {
  return analiseLimiters[plano];
}

/** Monta os headers padronizados X-RateLimit-* a partir do resultado do Ratelimit */
export function rateLimitHeaders(result: {
  limit: number;
  remaining: number;
  reset: number;
}) {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(Math.max(0, result.remaining)),
    "X-RateLimit-Reset": String(result.reset),
  };
}
