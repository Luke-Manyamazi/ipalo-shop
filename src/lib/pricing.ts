import type { CourierQuote } from "@/lib/courier";

/** Orders with a merchandise subtotal at or above this get free standard delivery. */
export const FREE_DELIVERY_THRESHOLD = 800;

/**
 * Promo codes. Override in production with the PROMO_CODES env var, e.g.
 *   PROMO_CODES="IPALO10:10,WELCOME15:15"
 * (code:percent-off, comma separated). Set PROMO_CODES="" to disable all codes.
 */
const DEFAULT_PROMO_CODES = "IPALO10:10";

function loadPromoCodes(): Map<string, number> {
  const raw = process.env.PROMO_CODES ?? DEFAULT_PROMO_CODES;
  const codes = new Map<string, number>();
  for (const entry of raw.split(",")) {
    const [code, pct] = entry.split(":").map((s) => s?.trim());
    const percent = Number(pct);
    if (code && Number.isFinite(percent) && percent > 0 && percent <= 100) {
      codes.set(code.toUpperCase(), percent);
    }
  }
  return codes;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface PromoResult {
  code: string;
  percent: number;
  discount: number;
}

/** Returns the discount for a code, or null if the code is unknown. */
export function applyPromoCode(code: string | undefined | null, subtotal: number): PromoResult | null {
  if (!code) return null;
  const normalised = code.trim().toUpperCase();
  const percent = loadPromoCodes().get(normalised);
  if (!percent) return null;
  return { code: normalised, percent, discount: round2((subtotal * percent) / 100) };
}

/** Makes standard delivery free once the subtotal reaches the threshold. */
export function applyFreeDelivery(quotes: CourierQuote[], subtotal: number): CourierQuote[] {
  if (subtotal < FREE_DELIVERY_THRESHOLD) return quotes;
  return quotes.map((q) =>
    q.serviceCode === "STANDARD" || /standard|economy/i.test(q.service)
      ? { ...q, price: 0, description: `${q.description} — free on orders over R${FREE_DELIVERY_THRESHOLD}` }
      : q
  );
}
