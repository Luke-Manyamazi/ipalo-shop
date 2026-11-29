/**
 * Server-side cart pricing and shipping quotes.
 *
 * Everything that affects what the customer pays (item prices, parcel weight,
 * delivery fee, free-delivery threshold) is calculated here from the database
 * and the delivery address — never trusted from the browser.
 */
import { supabase } from "@/lib/supabase-admin";
import { getCourierQuote, getDeliveryFeeByProvince } from "@/lib/courier";
import { getShippingZone, HOME_COUNTRY, type ShippingZone } from "@/lib/countries";

// ─── RATES ───────────────────────────────────────────────────────────────────
// International rates in ZAR. `base` covers the first kg; `perKg` is charged for
// each additional (started) kg. Adjust these to match your courier's tariffs.

type Rate = { base: number; perKg: number; minDays: number; maxDays: number };

export const INTERNATIONAL_RATES: Record<Exclude<ShippingZone, "DOMESTIC">, { standard: Rate; express: Rate }> = {
  SOUTHERN_AFRICA: {
    standard: { base: 350, perKg: 90, minDays: 5, maxDays: 10 },
    express: { base: 650, perKg: 150, minDays: 3, maxDays: 5 },
  },
  REST_OF_AFRICA: {
    standard: { base: 550, perKg: 160, minDays: 7, maxDays: 14 },
    express: { base: 950, perKg: 250, minDays: 4, maxDays: 7 },
  },
  EUROPE: {
    standard: { base: 650, perKg: 180, minDays: 7, maxDays: 14 },
    express: { base: 1100, perKg: 280, minDays: 3, maxDays: 6 },
  },
  NORTH_AMERICA: {
    standard: { base: 750, perKg: 200, minDays: 8, maxDays: 15 },
    express: { base: 1250, perKg: 320, minDays: 3, maxDays: 6 },
  },
  REST_OF_WORLD: {
    standard: { base: 850, perKg: 220, minDays: 10, maxDays: 20 },
    express: { base: 1400, perKg: 350, minDays: 4, maxDays: 8 },
  },
};

const DEFAULT_ITEM_WEIGHT_KG = 0.3;
const DEFAULT_FREE_DELIVERY_THRESHOLD = 800;

// ─── TYPES ───────────────────────────────────────────────────────────────────

export interface CartLineInput {
  productId: string;
  variantId?: string | null;
  quantity: number;
}

export interface PricedLine {
  productId: string;
  variantId: string | null;
  name: string;
  image: string | null;
  size: string | null;
  color: string | null;
  price: number;
  quantity: number;
}

export interface ShippingAddress {
  country: string; // ISO 3166-1 alpha-2
  province?: string;
  city?: string;
  suburb?: string;
  postalCode?: string;
}

export interface ShippingQuote {
  service: string;
  serviceCode: string;
  price: number;
  minDays: number;
  maxDays: number;
  description: string;
}

export class CheckoutError extends Error {}

// ─── CART PRICING ────────────────────────────────────────────────────────────

export async function priceCart(lines: CartLineInput[]) {
  const clean = lines.filter((l) => l?.productId && Number.isInteger(l.quantity) && l.quantity > 0);
  if (clean.length === 0) throw new CheckoutError("Your cart is empty");

  const productIds = [...new Set(clean.map((l) => l.productId))];
  const { data, error } = await supabase
    .from("products")
    .select("id, name, price, weight, active, images, variants:product_variants(id, size, color, stock, price)")
    .in("id", productIds);
  if (error) throw new Error(`priceCart: ${error.message}`);

  type Row = {
    id: string; name: string; price: string; weight: number | null; active: boolean; images: string[];
    variants: { id: string; size: string | null; color: string | null; stock: number; price: string | null }[];
  };
  const byId = new Map((data as unknown as Row[]).map((p) => [p.id, p]));

  let subtotal = 0;
  let weightKg = 0;
  const priced: PricedLine[] = clean.map((line) => {
    const product = byId.get(line.productId);
    if (!product || !product.active) throw new CheckoutError("An item in your cart is no longer available");

    const variant = line.variantId ? product.variants.find((v) => v.id === line.variantId) : null;
    if (line.variantId && !variant) throw new CheckoutError(`${product.name}: that option is no longer available`);
    if (variant && variant.stock < line.quantity) {
      throw new CheckoutError(`${product.name}: only ${variant.stock} left in stock`);
    }

    const price = Number(variant?.price ?? product.price);
    subtotal += price * line.quantity;
    weightKg += (product.weight ?? DEFAULT_ITEM_WEIGHT_KG) * line.quantity;

    return {
      productId: product.id,
      variantId: variant?.id ?? null,
      name: product.name,
      image: product.images?.[0] ?? null,
      size: variant?.size ?? null,
      color: variant?.color ?? null,
      price,
      quantity: line.quantity,
    };
  });

  return { lines: priced, subtotal: round(subtotal), weightKg: Math.max(weightKg, 0.5) };
}

// ─── SHIPPING ────────────────────────────────────────────────────────────────

async function getSettings(keys: string[]) {
  const { data } = await supabase.from("settings").select("key, value").in("key", keys);
  return Object.fromEntries((data ?? []).map((s: { key: string; value: string }) => [s.key, s.value]));
}

export async function getShippingQuotes(
  address: ShippingAddress,
  subtotal: number,
  weightKg: number
): Promise<ShippingQuote[]> {
  const zone = getShippingZone(address.country);
  if (!zone) throw new CheckoutError("Sorry, we don't ship to that country yet");

  if (zone !== "DOMESTIC") {
    const rates = INTERNATIONAL_RATES[zone];
    const extraKg = Math.max(0, Math.ceil(weightKg) - 1);
    const build = (code: string, label: string, r: Rate): ShippingQuote => ({
      service: label,
      serviceCode: code,
      price: round(r.base + extraKg * r.perKg),
      minDays: r.minDays,
      maxDays: r.maxDays,
      description: `Tracked international delivery · ${r.minDays}–${r.maxDays} business days. Import duties may apply.`,
    });
    return [
      build("INTL_STANDARD", "International Standard", rates.standard),
      build("INTL_EXPRESS", "International Express", rates.express),
    ];
  }

  // Domestic (South Africa): live courier rates when configured, province table otherwise.
  const settings = await getSettings(["free_delivery_threshold", "dispatch_suburb", "dispatch_postal_code"]);
  const threshold = Number(settings.free_delivery_threshold) || DEFAULT_FREE_DELIVERY_THRESHOLD;

  let quotes: ShippingQuote[];
  if (process.env.COURIER_GUY_API_KEY) {
    const live = await getCourierQuote({
      fromSuburb: settings.dispatch_suburb || "Sandton",
      fromPostalCode: settings.dispatch_postal_code || "2196",
      toSuburb: address.suburb || "",
      toPostalCode: address.postalCode || "",
      weight: weightKg,
    });
    quotes = live.map((q) => ({
      service: q.service,
      serviceCode: q.serviceCode,
      price: round(q.price),
      minDays: Math.max(1, q.estimatedDays - 1),
      maxDays: q.estimatedDays,
      description: q.description,
    }));
  } else {
    const standard = getDeliveryFeeByProvince(address.province || "", weightKg);
    quotes = [
      {
        service: "Standard Delivery",
        serviceCode: "STANDARD",
        price: round(standard),
        minDays: 3,
        maxDays: 7,
        description: "Door-to-door courier · 3–7 business days",
      },
      {
        service: "Express Delivery",
        serviceCode: "EXPRESS",
        price: round(standard * 1.6),
        minDays: 1,
        maxDays: 3,
        description: "Door-to-door courier · 1–3 business days",
      },
    ];
  }

  // Free standard delivery within South Africa over the threshold.
  if (subtotal >= threshold && quotes.length > 0) {
    const cheapest = quotes.reduce((a, b) => (b.price < a.price ? b : a));
    cheapest.price = 0;
    cheapest.description = `Free delivery on orders over R${threshold} · ${cheapest.description}`;
  }
  return quotes;
}

/** Everything checkout needs, computed server-side in one place. */
export async function quoteCheckout(lines: CartLineInput[], address: ShippingAddress) {
  const cart = await priceCart(lines);
  const quotes = await getShippingQuotes(address, cart.subtotal, cart.weightKg);
  return { ...cart, quotes, isDomestic: address.country?.toUpperCase() === HOME_COUNTRY };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
