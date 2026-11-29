import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { confirmPayFastITN, verifyPayFastITN } from "@/lib/payfast";
import { sendNewOrderAlert, sendOrderConfirmation } from "@/lib/email";

const PAYFAST_MERCHANT_ID = process.env.PAYFAST_MERCHANT_ID;

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const params = new URLSearchParams(body);
    const pfData = Object.fromEntries(params.entries());

    // Build param string for verification (excluding signature)
    const pfParamString = Array.from(params.entries())
      .filter(([key]) => key !== "signature")
      .map(([key, val]) => `${key}=${encodeURIComponent(val.trim())}`)
      .join("&");

    // 1. Signature must match
    if (!verifyPayFastITN(pfData, pfParamString)) {
      console.error("PayFast ITN signature invalid");
      return new NextResponse("Invalid signature", { status: 400 });
    }

    // 2. Must be for our merchant account
    if (PAYFAST_MERCHANT_ID && pfData["merchant_id"] !== PAYFAST_MERCHANT_ID) {
      console.error("PayFast ITN merchant_id mismatch");
      return new NextResponse("Invalid merchant", { status: 400 });
    }

    const orderId = pfData["m_payment_id"];
    const paymentStatus = pfData["payment_status"];
    const pfPaymentId = pfData["pf_payment_id"];
    const amount = parseFloat(pfData["amount_gross"]);

    if (!orderId) {
      return new NextResponse("Missing order ID", { status: 400 });
    }

    const order = await db.order.findUnique({
      where: { id: orderId },
      include: { items: true, user: { select: { email: true } } },
    });
    if (!order) {
      return new NextResponse("Unknown order", { status: 400 });
    }

    // 3. Ask PayFast to confirm the notification is genuine
    if (!(await confirmPayFastITN(pfParamString))) {
      console.error(`PayFast ITN failed server validation for order ${order.orderNumber}`);
      return new NextResponse("Validation failed", { status: 400 });
    }

    if (paymentStatus === "COMPLETE") {
      // 4. Amount paid must match the order total (to the cent)
      const expected = Number(order.total);
      if (!Number.isFinite(amount) || Math.abs(amount - expected) > 0.01) {
        console.error(
          `PayFast amount mismatch for order ${order.orderNumber}: paid ${amount}, expected ${expected}`
        );
        return new NextResponse("Amount mismatch", { status: 400 });
      }

      // 5. Idempotent: PayFast may resend ITNs — only process once
      if (order.paymentStatus === "PAID") {
        return new NextResponse("OK", { status: 200 });
      }

      await db.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: orderId },
          data: {
            status: "CONFIRMED",
            paymentStatus: "PAID",
            paymentRef: pfPaymentId,
            payment: {
              upsert: {
                create: {
                  provider: "payfast",
                  amount,
                  currency: "ZAR",
                  status: "PAID",
                  pfPaymentId,
                  raw: pfData as object,
                },
                update: {
                  status: "PAID",
                  amount,
                  pfPaymentId,
                  raw: pfData as object,
                },
              },
            },
          },
        });

        // Reduce stock for variant-tracked items (never below zero)
        for (const item of order.items) {
          if (!item.variantId) continue;
          const updated = await tx.productVariant.updateMany({
            where: { id: item.variantId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (updated.count === 0) {
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stock: 0 },
            });
            console.warn(
              `Stock ran out for variant ${item.variantId} on paid order ${order.orderNumber} — check fulfilment`
            );
          }
        }
      });

      // Send emails once per order (PayFast can resend ITNs)
      const claimed = await db.order.updateMany({
        where: { id: orderId, confirmationEmailSentAt: null },
        data: { confirmationEmailSentAt: new Date() },
      });
      if (claimed.count === 1) {
        await Promise.allSettled([
          sendOrderConfirmation(order.user.email, order),
          sendNewOrderAlert({ ...order, customerEmail: order.user.email }),
        ]);
      }
    } else if (paymentStatus === "FAILED" || paymentStatus === "CANCELLED") {
      if (order.paymentStatus !== "PAID") {
        await db.order.update({
          where: { id: orderId },
          data: { paymentStatus: "FAILED" },
        });
      }
    }

    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error("PayFast ITN error:", error);
    return new NextResponse("Error", { status: 500 });
  }
}
