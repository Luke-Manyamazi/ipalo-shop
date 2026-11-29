import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { PAYFAST_URL, generatePayFastForm } from "@/lib/payfast";
import { generateOrderNumber } from "@/lib/utils";
import { auth } from "@/lib/auth";
import { quoteCheckout, CheckoutError } from "@/lib/shipping";
import { countryName } from "@/lib/countries";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const { items, address, serviceCode } = await req.json();

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }
    if (!address?.country) {
      return NextResponse.json({ error: "Please choose a country" }, { status: 400 });
    }

    // Prices, weight and delivery fee are recalculated here — the browser only
    // tells us what's in the cart, where it's going, and which service was picked.
    const { lines, subtotal, quotes } = await quoteCheckout(items, address);
    const delivery = quotes.find((q) => q.serviceCode === serviceCode);
    if (!delivery) {
      return NextResponse.json({ error: "Please choose a delivery option" }, { status: 400 });
    }
    const deliveryFee = delivery.price;
    const total = Math.round((subtotal + deliveryFee) * 100) / 100;

    const orderNumber = generateOrderNumber();

    // Get or create user
    let userId = session?.user?.id;
    if (!userId) {
      // Guest checkout — create guest account
      const guestUser = await db.user.upsert({
        where: { email: address.email },
        update: {},
        create: {
          email: address.email,
          name: `${address.firstName} ${address.lastName}`,
          phone: address.phone,
        },
      });
      userId = guestUser.id;
    }

    // Create order
    const order = await db.order.create({
      data: {
        orderNumber,
        userId,
        subtotal,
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
        shippingCountry: countryName(address.country),
        courierService: delivery.service,
        estimatedDelivery: new Date(Date.now() + delivery.maxDays * 24 * 60 * 60 * 1000),
        items: {
          create: lines.map((line) => ({
            productId: line.productId,
            variantId: line.variantId,
            name: line.name,
            image: line.image,
            price: line.price,
            quantity: line.quantity,
            size: line.size,
            color: line.color,
          })),
        },
      },
    });

    // Generate PayFast form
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
