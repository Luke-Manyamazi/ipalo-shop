import { NextRequest, NextResponse } from "next/server";
import { applyPromoCode } from "@/lib/pricing";

// Lets the checkout page preview a promo code. The real discount is
// recalculated in /api/checkout from database prices.
export async function POST(req: NextRequest) {
  try {
    const { code, subtotal } = await req.json();
    const result = applyPromoCode(String(code ?? ""), Number(subtotal) || 0);
    if (!result) {
      return NextResponse.json({ error: "That code isn't valid" }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
