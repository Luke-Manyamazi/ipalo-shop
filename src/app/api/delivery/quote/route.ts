import { NextRequest, NextResponse } from "next/server";
import { quoteCheckout, CheckoutError } from "@/lib/shipping";

/**
 * POST { items: [{ productId, variantId, quantity }], address: { country, province, city, suburb, postalCode } }
 * Returns delivery options priced for this cart and destination.
 */
export async function POST(req: NextRequest) {
  try {
    const { items, address } = await req.json();
    if (!address?.country) {
      return NextResponse.json({ quotes: [], error: "Please choose a country" }, { status: 400 });
    }

    const { quotes, subtotal } = await quoteCheckout(items ?? [], address);
    return NextResponse.json({ quotes, subtotal });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json({ quotes: [], error: error.message }, { status: 400 });
    }
    console.error("Delivery quote error:", error);
    return NextResponse.json({ quotes: [], error: "Could not calculate delivery" }, { status: 500 });
  }
}
