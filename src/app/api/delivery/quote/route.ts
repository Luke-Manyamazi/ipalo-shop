import { NextRequest, NextResponse } from "next/server";
import { getCourierQuote } from "@/lib/courier";
import { applyFreeDelivery } from "@/lib/pricing";

export async function POST(req: NextRequest) {
  try {
    const { toSuburb, toPostalCode, weight = 0.5, subtotal = 0 } = await req.json();

    // Try The Courier Guy API first, fall back to zone pricing
    const rawQuotes = await getCourierQuote({
      fromSuburb: process.env.DISPATCH_SUBURB || "Sandton",
      fromPostalCode: process.env.DISPATCH_POSTAL_CODE || "2196",
      toSuburb: toSuburb || "Unknown",
      toPostalCode: toPostalCode || "0000",
      weight: Math.min(Math.max(Number(weight) || 0.5, 0.5), 50),
    });

    // Subtotal here is only for display — checkout recalculates it server-side.
    const quotes = applyFreeDelivery(rawQuotes, Number(subtotal) || 0).map((q) => ({
      ...q,
      price: Math.round(q.price * 100) / 100,
    }));

    return NextResponse.json({ quotes });
  } catch (error) {
    console.error("Delivery quote error:", error);
    return NextResponse.json({ quotes: [], error: "Could not fetch quotes" }, { status: 500 });
  }
}
