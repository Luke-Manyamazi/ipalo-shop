import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Package, ArrowLeft, ShoppingBag } from "lucide-react";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Awaiting payment",
  CONFIRMED: "Confirmed",
  PROCESSING: "Being packed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth/login?from=/account/orders");
  }

  const orders = await db.order
    .findMany({
      where: {
        OR: [{ userId: session.user.id }, ...(session.user.email ? [{ user: { email: session.user.email } }] : [])],
        // Hide abandoned checkouts that were never paid
        NOT: { status: "PENDING", paymentStatus: { in: ["UNPAID", "FAILED"] } },
      },
      orderBy: { createdAt: "desc" },
      include: { items: { select: { name: true, quantity: true, size: true, color: true } } },
    })
    .catch((error) => {
      console.error("Account orders error:", error);
      return [];
    });

  return (
    <div className="bg-white min-h-[70vh]">
      {/* Header */}
      <section className="bg-[#f8f5f0] px-4 py-16 sm:py-20">
        <div className="max-w-3xl mx-auto">
          <Link
            href="/account"
            className="inline-flex items-center gap-2 text-xs text-neutral-500 hover:text-[#0a0a0a] transition-colors mb-5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to account
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white border border-[#e5e5e5] flex items-center justify-center">
              <Package className="h-4 w-4 text-[#c9a96e]" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-light tracking-tight text-[#0a0a0a]">
              Your Orders
            </h1>
          </div>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 py-12 sm:py-16">
        {orders.length === 0 ? (
          /* Empty state */
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-[#f8f5f0] flex items-center justify-center mx-auto mb-5">
              <ShoppingBag className="h-7 w-7 text-[#c9a96e]" />
            </div>
            <h2 className="text-lg font-semibold text-[#0a0a0a] mb-2">
              No orders yet
            </h2>
            <p className="text-sm text-neutral-500 mb-8 leading-relaxed max-w-xs mx-auto">
              When you place your first order, it will appear here so you can
              track it.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 bg-[#0a0a0a] text-white px-7 py-3 rounded-full text-sm font-medium hover:bg-[#c9a96e] transition-colors duration-300"
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="border border-[#e5e5e5] rounded-2xl p-5">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <p className="font-mono text-sm font-medium">{order.orderNumber}</p>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString("en-ZA")} · {formatPrice(Number(order.total))}
                    </p>
                  </div>
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#c9a96e]/10 text-[#8a6d3b] flex-shrink-0">
                    {STATUS_LABELS[order.status] ?? order.status}
                  </span>
                </div>
                <ul className="text-sm text-neutral-600 space-y-0.5">
                  {order.items.map((item, i) => (
                    <li key={i}>
                      {item.quantity} × {item.name}
                      {(item.size || item.color) && (
                        <span className="text-neutral-400"> ({[item.size, item.color].filter(Boolean).join(" / ")})</span>
                      )}
                    </li>
                  ))}
                </ul>
                {order.courierRef && (
                  <p className="text-xs text-neutral-500 mt-3">
                    Tracking: <span className="font-mono">{order.courierRef}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
