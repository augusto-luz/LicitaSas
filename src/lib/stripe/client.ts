import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2025-02-24.acacia",
});

export const PLANO_PARA_PRICE_ID: Record<"LITE" | "PRO" | "PREMIUM", string | undefined> = {
  LITE: process.env.STRIPE_PRICE_LITE,
  PRO: process.env.STRIPE_PRICE_PRO,
  PREMIUM: process.env.STRIPE_PRICE_PREMIUM,
};

export const PRICE_ID_PARA_PLANO: Record<string, "LITE" | "PRO" | "PREMIUM"> = Object.fromEntries(
  Object.entries(PLANO_PARA_PRICE_ID)
    .filter(([, v]) => !!v)
    .map(([plano, priceId]) => [priceId as string, plano as "LITE" | "PRO" | "PREMIUM"])
);
