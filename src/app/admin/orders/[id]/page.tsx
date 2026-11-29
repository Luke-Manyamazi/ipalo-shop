import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, CreditCard, User, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { updateOrderStatus } from "@/lib/admin-actions";
import { ORDER_STATUS_CONFIG, PAYMENT_STATUS_CONFIG, type OrderStatusKey } from "@/lib/admin-config";

interface Props {
  params: Promise<{ id: string }>;
}

async function getOrder(id: string) {
  try {
    return await db.order.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: true,
        payment: true,
      },
    });
  } catch {
    return null;
  }
}

export default async function AdminOrderDetailPage({ params }: Props) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  const status = ORDER_STATUS_CONFIG[order.status as OrderStatusKey] ?? ORDER_STATUS_CONFIG.PENDING;
  const payment = PAYMENT_STATUS_CONFIG[order.paymentStatus] ?? PAYMENT_STATUS_CONFIG.UNPAID;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/orders" className="p-2 hover:bg-[#e8e0d4] rounded-lg transition-colors" aria-label="Back to orders">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight font-mono">{order.orderNumber}</h1>
            <p className="text-sm text-neutral-500 mt-1">
              Placed {new Date(order.createdAt).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={status.variant}>{status.label}</Badge>
          <Badge variant={payment.variant}>{payment.label}</Badge>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6">
        {/* Items */}
        <div className="bg-white rounded-xl">
          <div className="px-6 py-4 border-b border-[#f0f0f0]">
            <h2 className="font-semibold">Items ({order.items.length})</h2>
          </div>
          <div className="divide-y divide-[#f0f0f0]">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-4 px-6 py-4">
                <div className="relative h-14 w-14 rounded-lg bg-[#f8f5f0] overflow-hidden flex-shrink-0">
                  {item.image && <Image src={item.image} alt={item.name} fill sizes="56px" className="object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {[item.size, item.color].filter(Boolean).join(" · ") || "One size"} × {item.quantity}
                  </p>
                </div>
                <p className="text-sm font-semibold">{formatPrice(Number(item.price) * item.quantity)}</p>
              </div>
            ))}
          </div>
          <dl className="px-6 py-4 border-t border-[#f0f0f0] space-y-2 text-sm">
            <div className="flex justify-between text-neutral-500">
              <dt>Subtotal</dt>
              <dd>{formatPrice(Number(order.subtotal))}</dd>
            </div>
            <div className="flex justify-between text-neutral-500">
              <dt>Delivery</dt>
              <dd>{Number(order.deliveryFee) === 0 ? "Free" : formatPrice(Number(order.deliveryFee))}</dd>
            </div>
            <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#f0f0f0]">
              <dt>Total</dt>
              <dd>{formatPrice(Number(order.total))}</dd>
            </div>
          </dl>
          {order.notes && (
            <div className="px-6 py-4 border-t border-[#f0f0f0]">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1">Customer note</p>
              <p className="text-sm text-neutral-700 whitespace-pre-line">{order.notes}</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Status update */}
          <form action={updateOrderStatus} className="bg-white rounded-xl p-5 space-y-3">
            <input type="hidden" name="orderId" value={order.id} />
            <label htmlFor="status" className="text-sm font-semibold block">Order status</label>
            <select
              id="status"
              name="status"
              defaultValue={order.status}
              className="w-full h-10 rounded-lg border border-[#e5e5e5] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            >
              {Object.entries(ORDER_STATUS_CONFIG).map(([value, { label }]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <button type="submit" className="w-full h-10 rounded-lg bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors">
              Update status
            </button>
          </form>

          <InfoCard icon={User} title="Customer">
            <p className="font-medium">{order.user?.name || "Guest"}</p>
            <p className="text-neutral-500">{order.user?.email}</p>
            {order.user?.phone && <p className="text-neutral-500">{order.user.phone}</p>}
          </InfoCard>

          <InfoCard icon={MapPin} title="Ship to">
            <p className="font-medium">{order.shippingFirstName} {order.shippingLastName}</p>
            <p className="text-neutral-500">{order.shippingStreet}</p>
            <p className="text-neutral-500">{order.shippingSuburb}, {order.shippingCity}</p>
            <p className="text-neutral-500">{order.shippingProvince}, {order.shippingPostalCode}</p>
            <p className="text-neutral-500">{order.shippingPhone}</p>
          </InfoCard>

          <InfoCard icon={Truck} title="Delivery">
            <p className="text-neutral-500">{order.courierService || "Courier not assigned"}</p>
            {order.courierRef && <p className="text-neutral-500 font-mono text-xs">Ref: {order.courierRef}</p>}
            {order.estimatedDelivery && (
              <p className="text-neutral-500">ETA {new Date(order.estimatedDelivery).toLocaleDateString("en-ZA")}</p>
            )}
          </InfoCard>

          <InfoCard icon={CreditCard} title="Payment">
            <p className="text-neutral-500 capitalize">{order.payment?.provider || order.paymentMethod || "—"}</p>
            {order.paymentRef && <p className="text-neutral-500 font-mono text-xs">Ref: {order.paymentRef}</p>}
            {order.payment?.pfPaymentId && <p className="text-neutral-500 font-mono text-xs">PayFast: {order.payment.pfPaymentId}</p>}
          </InfoCard>
        </div>
      </div>
    </div>
  );
}

function InfoCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <Icon className="h-4 w-4 text-neutral-400" />
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      <div className="text-sm space-y-0.5">{children}</div>
    </div>
  );
}
