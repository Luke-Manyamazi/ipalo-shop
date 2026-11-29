import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { OrderActions } from "@/components/admin/OrderActions";

export const dynamic = "force-dynamic";

const PAYMENT_BADGE = {
  UNPAID: { label: "Unpaid", variant: "warning" as const },
  PAID: { label: "Paid", variant: "success" as const },
  FAILED: { label: "Payment failed", variant: "destructive" as const },
  REFUNDED: { label: "Refunded", variant: "destructive" as const },
};

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true, phone: true } },
      items: true,
      payment: true,
    },
  });
  if (!order) notFound();

  const payment = PAYMENT_BADGE[order.paymentStatus];

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-4">
        <Link href="/admin/orders" className="p-2 hover:bg-[#e8e0d4] rounded-lg transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-semibold tracking-tight font-mono">{order.orderNumber}</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Placed {order.createdAt.toLocaleString("en-ZA")}
          </p>
        </div>
        <Badge variant={payment.variant}>{payment.label}</Badge>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl p-6">
            <h2 className="font-semibold mb-4">Items</h2>
            <div className="divide-y divide-[#f0f0f0]">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center gap-4 py-3">
                  <div className="relative w-12 h-14 rounded-md overflow-hidden bg-[#f8f5f0] flex-shrink-0">
                    {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" sizes="48px" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-neutral-400">
                      {[item.size, item.color].filter(Boolean).join(" / ") || "—"} · {formatPrice(Number(item.price))} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-medium">{formatPrice(Number(item.price) * item.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-[#f0f0f0] mt-2 pt-4 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-500">Subtotal</span>
                <span>{formatPrice(Number(order.subtotal))}</span>
              </div>
              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Discount ({order.discountCode})</span>
                  <span>−{formatPrice(Number(order.discount))}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-neutral-500">Delivery ({order.courierService || "—"})</span>
                <span>{Number(order.deliveryFee) === 0 ? "FREE" : formatPrice(Number(order.deliveryFee))}</span>
              </div>
              <div className="flex justify-between font-semibold pt-1">
                <span>Total</span>
                <span>{formatPrice(Number(order.total))}</span>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl p-6 text-sm space-y-1">
              <h2 className="font-semibold mb-3">Customer</h2>
              <p>{order.user.name || `${order.shippingFirstName} ${order.shippingLastName}`}</p>
              <p className="text-neutral-500">{order.user.email}</p>
              <p className="text-neutral-500">{order.shippingPhone}</p>
            </div>
            <div className="bg-white rounded-xl p-6 text-sm space-y-1">
              <h2 className="font-semibold mb-3">Ship to</h2>
              <p>{order.shippingFirstName} {order.shippingLastName}</p>
              <p className="text-neutral-500">{order.shippingStreet}</p>
              <p className="text-neutral-500">{order.shippingSuburb}, {order.shippingCity}</p>
              <p className="text-neutral-500">{order.shippingProvince} {order.shippingPostalCode}</p>
            </div>
          </div>

          {order.payment && (
            <div className="bg-white rounded-xl p-6 text-sm space-y-1">
              <h2 className="font-semibold mb-3">Payment</h2>
              <p>PayFast reference: <span className="font-mono">{order.payment.pfPaymentId || "—"}</span></p>
              <p className="text-neutral-500">
                {formatPrice(Number(order.payment.amount))} · updated {order.payment.updatedAt.toLocaleString("en-ZA")}
              </p>
            </div>
          )}
        </div>

        <OrderActions orderId={order.id} status={order.status} courierRef={order.courierRef} notes={order.notes} />
      </div>
    </div>
  );
}
