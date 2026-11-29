"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Package, Mail } from "lucide-react";

interface TrackedOrder {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  courierService: string | null;
  courierRef: string | null;
  estimatedDelivery: string | null;
  total: number;
  shippingCity: string;
  shippingProvince: string;
  items: { name: string; quantity: number; size: string | null; color: string | null }[];
}

const STEPS = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;
const STEP_LABELS: Record<string, string> = {
  PENDING: "Awaiting payment",
  CONFIRMED: "Order confirmed",
  PROCESSING: "Being packed",
  SHIPPED: "On its way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

function OrderResult({ order }: { order: TrackedOrder }) {
  const current = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  return (
    <div className="mt-6 border-t border-[#f0f0f0] pt-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-sm font-medium">{order.orderNumber}</p>
          <p className="text-xs text-neutral-400 mt-0.5">
            Placed {new Date(order.createdAt).toLocaleDateString("en-ZA")} · R{order.total.toFixed(2)}
          </p>
        </div>
        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#c9a96e]/10 text-[#8a6d3b]">
          {STEP_LABELS[order.status] ?? order.status}
        </span>
      </div>

      {current >= 0 && (
        <ol className="grid grid-cols-4 gap-2">
          {STEPS.map((step, i) => (
            <li key={step} className="text-center">
              <div className={`h-1.5 rounded-full ${i <= current ? "bg-[#c9a96e]" : "bg-[#f0f0f0]"}`} />
              <p className={`text-[10px] mt-1.5 ${i <= current ? "text-[#0a0a0a]" : "text-neutral-400"}`}>
                {STEP_LABELS[step]}
              </p>
            </li>
          ))}
        </ol>
      )}

      {order.courierRef && (
        <p className="text-sm">
          Tracking number: <span className="font-mono font-medium">{order.courierRef}</span>{" "}
          <a
            href="https://www.thecourierguy.co.za/track"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#c9a96e] hover:underline"
          >
            Track with The Courier Guy
          </a>
        </p>
      )}

      <ul className="text-sm text-neutral-600 space-y-1">
        {order.items.map((item, i) => (
          <li key={i}>
            {item.quantity} × {item.name}
            {(item.size || item.color) && (
              <span className="text-neutral-400"> ({[item.size, item.color].filter(Boolean).join(" / ")})</span>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-neutral-400">
        Delivering to {order.shippingCity}, {order.shippingProvince}
        {order.courierService ? ` via ${order.courierService}` : ""}
      </p>
    </div>
  );
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "not-found" | "error" | "found">("idle");
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setOrder(null);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, email }),
      });
      if (res.status === 404) return setStatus("not-found");
      if (!res.ok) return setStatus("error");
      setOrder(await res.json());
      setStatus("found");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="bg-white">
      {/* Header */}
      <section className="bg-[#f8f5f0] px-4 py-20 sm:py-24">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-[#c9a96e] mb-4 font-medium">
            Tracking
          </p>
          <h1 className="text-4xl sm:text-5xl font-light tracking-tight text-[#0a0a0a]">
            Track your order
          </h1>
          <p className="mt-4 text-neutral-500 text-base leading-relaxed">
            Enter your order number and email address to track your delivery.
          </p>
        </div>
      </section>

      <section className="max-w-xl mx-auto px-4 py-16 sm:py-20">
        <div className="bg-white rounded-2xl border border-[#e5e5e5] shadow-sm p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-full bg-[#c9a96e]/10 flex items-center justify-center">
              <Package className="h-4 w-4 text-[#c9a96e]" />
            </div>
            <h2 className="font-semibold text-[#0a0a0a] tracking-tight">
              Order lookup
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-2 uppercase tracking-wider">
                Order number
              </label>
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                required
                placeholder="IPL-XXXXXXXX-XXXX"
                className="w-full px-4 py-3 rounded-xl border border-[#e5e5e5] bg-white text-sm text-[#0a0a0a] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#c9a96e]/30 focus:border-[#c9a96e] transition-colors font-mono"
              />
              <p className="text-xs text-neutral-400 mt-2">
                Order numbers start with{" "}
                <span className="font-mono font-medium text-neutral-600">
                  IPL-
                </span>{" "}
                and can be found in your confirmation email.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-2 uppercase tracking-wider">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl border border-[#e5e5e5] bg-white text-sm text-[#0a0a0a] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#c9a96e]/30 focus:border-[#c9a96e] transition-colors"
              />
            </div>

            {status === "error" && (
              <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                Something went wrong looking up your order. Please try again.
              </div>
            )}

            {status === "not-found" && (
              <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                We couldn&apos;t find an order matching those details. Please
                check your order number and email and try again.
              </div>
            )}

            <button
              type="submit"
              disabled={status === "loading"}
              className="w-full flex items-center justify-center gap-2 bg-[#0a0a0a] text-white py-3.5 rounded-full text-sm font-medium hover:bg-[#c9a96e] transition-colors duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {status === "loading" ? (
                <>
                  <span className="w-3.5 h-3.5 border border-white border-t-transparent rounded-full animate-spin" />
                  Looking up order…
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Track order
                </>
              )}
            </button>
          </form>

          {status === "found" && order && <OrderResult order={order} />}
        </div>

        {/* Signed-in shortcut */}
        <div className="mt-6 text-center">
          <p className="text-sm text-neutral-500">
            Have an account?{" "}
            <Link
              href="/account/orders"
              className="text-[#c9a96e] hover:underline font-medium"
            >
              View your order history
            </Link>
          </p>
        </div>

        {/* Trouble */}
        <div className="mt-10 bg-[#f8f5f0] rounded-2xl p-6 text-center">
          <div className="w-9 h-9 rounded-full bg-white border border-[#e5e5e5] flex items-center justify-center mx-auto mb-3">
            <Mail className="h-4 w-4 text-[#c9a96e]" />
          </div>
          <h3 className="font-semibold text-[#0a0a0a] text-sm mb-1">
            Having trouble?
          </h3>
          <p className="text-xs text-neutral-500 mb-3 leading-relaxed">
            If you can&apos;t locate your order or tracking is not updating,
            reach out and we&apos;ll look into it for you.
          </p>
          <a
            href="mailto:hello@ipalo.co.za"
            className="text-sm text-[#c9a96e] hover:underline font-medium"
          >
            hello@ipalo.co.za
          </a>
        </div>
      </section>
    </div>
  );
}
