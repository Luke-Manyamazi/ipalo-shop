import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAdminSession } from "@/lib/admin";
import { sendShippedEmail } from "@/lib/email";

const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"] as const;
type Status = (typeof STATUSES)[number];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const body = await req.json();
    const status = body.status as Status | undefined;
    if (status && !STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const before = await db.order.findUnique({ where: { id }, select: { status: true } });
    if (!before) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const order = await db.order.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(status === "REFUNDED" && { paymentStatus: "REFUNDED" as const }),
        ...(typeof body.courierRef === "string" && { courierRef: body.courierRef.trim() || null }),
        ...(typeof body.notes === "string" && { notes: body.notes }),
      },
      include: { items: true, user: { select: { email: true } } },
    });

    let emailed = false;
    if (status === "SHIPPED" && before.status !== "SHIPPED" && body.notifyCustomer !== false) {
      emailed = await sendShippedEmail(order.user.email, order);
    }

    return NextResponse.json({ ok: true, emailed });
  } catch (error) {
    console.error("Update order error:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
