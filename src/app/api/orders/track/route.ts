import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// Look up an order by order number + the email it was placed with.
// Both must match; the same "not found" response is returned otherwise.
export async function POST(req: NextRequest) {
  try {
    const { orderNumber, email } = await req.json();
    const number = String(orderNumber ?? "").trim().toUpperCase();
    const mail = String(email ?? "").trim().toLowerCase();
    if (!number || !mail) {
      return NextResponse.json({ error: "Enter your order number and email" }, { status: 400 });
    }

    const order = await db.order.findUnique({
      where: { orderNumber: number },
      select: {
        orderNumber: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        courierService: true,
        courierRef: true,
        estimatedDelivery: true,
        total: true,
        shippingCity: true,
        shippingProvince: true,
        user: { select: { email: true } },
        items: { select: { name: true, quantity: true, size: true, color: true } },
      },
    });

    if (!order || order.user.email.toLowerCase() !== mail) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { user, ...publicOrder } = order;
    return NextResponse.json({ ...publicOrder, total: Number(order.total) });
  } catch (error) {
    console.error("Track order error:", error);
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }
}
