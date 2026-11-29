import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { PAYFAST_URL, generatePayFastForm } from "@/lib/payfast";
import { generateOrderNumber } from "@/lib/utils";
import { auth } from "@/lib/auth";
import { getCourierQuote } from "@/lib/courier";
import { applyFreeDelivery, applyPromoCode } from "@/lib/pricing";

const MAX_LINES = 50;
const MAX_QTY_PER_LINE = 20;

interface CheckoutItemInput {
  productId: string;
  variantId?: string;
  quantity: number;
}

class CheckoutError extends Error {}

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const { items, address, delivery, promoCode } = await req.json();

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }
    if (items.length > MAX_LINES) {
      return NextResponse.json({ error: "Too many items" }, { status: 400 });
    }
    if (!address?.email || !address?.firstName || !address?.lastName) {
      return NextResponse.json({ error: "Missing address details" }, { status: 400 });
    }
    address.email = String(address.email).trim().toLowerCase();

    // Only trust IDs and quantities from the client — never prices.
    const requested: CheckoutItemInput[] = items.map((i: CheckoutItemInput) => ({
      productId: String(i.productId),
      variantId: i.variantId ? String(i.variantId) : undefined,
      quantity: Number(i.quantity),
    }));
    for (const r of requested) {
      if (!Number.isInteger(r.quantity) || r.quantity < 1 || r.quantity > MAX_QTY_PER_LINE) {
        return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
      }
    }

    const products = await db.product.findMany({
      where: { id: { in: requested.map((r) => r.productId) }, active: true },
      include: { variants: true },
    });
    const productById = new Map(products.map((p) => [p.id, p]));

    const lines = requested.map((r) => {
      const product = productById.get(r.productId);
      if (!product) throw new CheckoutError("A product in your cart is no longer available");

      const variant = r.variantId
        ? product.variants.find((v) => v.id === r.variantId)
        : undefined;
      if (r.variantId && !variant) {
        throw new CheckoutError(`Selected option for ${product.name} is no longer available`);
      }
      if (!r.variantId && product.variants.length > 0) {
        throw new CheckoutError(`Please choose a size/colour for ${product.name}`);
      }
      if (variant && variant.stock < r.quantity) {
        throw new CheckoutError(`Not enough stock for ${product.name}`);
      }

      const unitPrice = Number(variant?.price ?? product.price);
      return {
        productId: product.id,
        variantId: variant?.id ?? null,
        name: product.name,
        image: product.images[0] ?? null,
        price: unitPrice,
        quantity: r.quantity,
        size: variant?.size ?? null,
        color: variant?.color ?? null,
      };
    });

    const subtotal = round2(lines.reduce((sum, l) => sum + l.price * l.quantity, 0));

    const promo = applyPromoCode(promoCode, subtotal);
    if (promoCode && !promo) {
      return NextResponse.json({ error: "That promo code isn't valid" }, { status: 400 });
    }
    const discount = promo?.discount ?? 0;

    // Re-quote delivery on the server and match the service the customer picked.
    // Weight mirrors the checkout page's estimate (0.5kg per cart line).
    const rawQuotes = await getCourierQuote({
      fromSuburb: process.env.DISPATCH_SUBURB || "Sandton",
      fromPostalCode: process.env.DISPATCH_POSTAL_CODE || "2196",
      toSuburb: address.suburb || "Unknown",
      toPostalCode: address.postalCode || "0000",
      weight: lines.length * 0.5,
    });
    const quotes = applyFreeDelivery(rawQuotes, subtotal);
    const chosen = quotes.find((q) => q.serviceCode === delivery?.serviceCode);
    if (!chosen) {
      return NextResponse.json(
        { error: "Delivery option unavailable — please refresh delivery quotes" },
        { status: 400 }
      );
    }
    const deliveryFee = round2(chosen.price);
    const total = round2(subtotal - discount + deliveryFee);

    const orderNumber = generateOrderNumber();

    // Signed-in customers get the order on their account. Guests are only
    // linked to an existing account if that account is itself a guest record
    // (no password / OAuth); otherwise anyone typing someone else's email could
    // attach orders to that person's account.
    let userId = session?.user?.id;
    if (!userId) {
      const existing = await db.user.findUnique({
        where: { email: address.email },
        include: { accounts: { select: { id: true }, take: 1 } },
      });
      if (existing && (existing.password || existing.emailVerified || existing.accounts.length > 0)) {
        return NextResponse.json(
          { error: "An account exists for this email — please sign in to check out" },
          { status: 409 }
        );
      }
      const guestUser =
        existing ??
        (await db.user.create({
          data: {
            email: address.email,
            name: `${address.firstName} ${address.lastName}`,
            phone: address.phone,
          },
        }));
      userId = guestUser.id;
    }

    const order = await db.order.create({
      data: {
        orderNumber,
        userId,
        subtotal,
        discount,
        discountCode: promo?.code ?? null,
        deliveryFee,
        total,
        shippingFirstName: address.firstName,
        shippingLastName: address.lastName,
        shippingPhone: address.phone,
        shippingStreet: address.street,
        shippingSuburb: address.suburb,
        shippingCity: address.city,
        shippingProvince: address.province,
        shippingPostalCode: address.postalCode,
        courierService: chosen.service,
        items: { create: lines },
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const formData = generatePayFastForm({
      orderId: order.id,
      orderNumber,
      amount: total,
      itemName: `ipalo Order ${orderNumber}`,
      buyerFirstName: address.firstName,
      buyerLastName: address.lastName,
      buyerEmail: address.email,
      returnUrl: `${appUrl}/checkout/success?order=${orderNumber}`,
      cancelUrl: `${appUrl}/checkout?cancelled=true`,
      notifyUrl: `${appUrl}/api/payfast/itn`,
    });

    return NextResponse.json({
      orderId: order.id,
      orderNumber,
      payfastUrl: PAYFAST_URL,
      formData,
    });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Checkout error:", error);
    return NextResponse.json({ error: "Checkout failed" }, { status: 500 });
  }
}
