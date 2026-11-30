import Link from "next/link";
import { ShoppingBag, Heart, Mail } from "lucide-react";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const HOUR = 60 * 60 * 1000;

async function getData() {
  try {
    const [users, topCarted, topWishlisted] = await Promise.all([
      db.user.findMany({
        where: { cart: { some: {} } },
        orderBy: { cartUpdatedAt: "asc" },
        select: {
          id: true,
          name: true,
          email: true,
          cartUpdatedAt: true,
          cartRemindersSent: true,
          cartLastRemindedAt: true,
          cartRemindersOptOut: true,
          cart: {
            select: {
              id: true,
              quantity: true,
              product: { select: { name: true, slug: true, price: true } },
              variant: { select: { size: true, color: true, price: true } },
            },
          },
        },
      }),
      db.cartItem.groupBy({
        by: ["productId"],
        _sum: { quantity: true },
        _count: { _all: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
      db.wishlistItem.groupBy({
        by: ["productId"],
        _count: { _all: true },
        orderBy: { _count: { productId: "desc" } },
        take: 5,
      }),
    ]);

    const ids = [...new Set([...topCarted, ...topWishlisted].map((r) => r.productId))];
    const names = new Map(
      (await db.product.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })).map((p) => [p.id, p.name])
    );

    const carts = users.map((u) => {
      const items = u.cart.map((c) => {
        const unit = Number(c.variant?.price ?? c.product.price);
        return {
          id: c.id,
          name: c.product.name,
          slug: c.product.slug,
          detail: [c.variant?.size, c.variant?.color].filter(Boolean).join(" · "),
          quantity: c.quantity,
          lineTotal: unit * c.quantity,
        };
      });
      const hours = u.cartUpdatedAt ? (Date.now() - u.cartUpdatedAt.getTime()) / HOUR : 0;
      return {
        ...u,
        items,
        units: items.reduce((s, i) => s + i.quantity, 0),
        value: items.reduce((s, i) => s + i.lineTotal, 0),
        hours,
      };
    });

    return {
      carts,
      topCarted: topCarted.map((r) => ({
        name: names.get(r.productId) ?? "—",
        units: r._sum.quantity ?? 0,
        customers: r._count._all,
      })),
      topWishlisted: topWishlisted.map((r) => ({ name: names.get(r.productId) ?? "—", saves: r._count._all })),
    };
  } catch (err) {
    console.error("admin carts:", err);
    return { carts: [], topCarted: [], topWishlisted: [] };
  }
}

function age(hours: number) {
  if (hours < 1) return "just now";
  if (hours < 24) return `${Math.floor(hours)}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ${Math.floor(hours % 24)}h ago`;
}

function status(hours: number, optOut: boolean) {
  if (optOut) return { label: "Opted out", variant: "outline" as const };
  if (hours >= 48) return { label: "Abandoned 48h+", variant: "destructive" as const };
  if (hours >= 24) return { label: "Abandoned 24h+", variant: "warning" as const };
  return { label: "Active", variant: "success" as const };
}

export default async function AdminCartsPage() {
  const { carts, topCarted, topWishlisted } = await getData();
  const abandoned = carts.filter((c) => c.hours >= 24);

  const TILES = [
    { label: "Open carts", value: carts.length.toLocaleString() },
    { label: "Items in carts", value: carts.reduce((s, c) => s + c.units, 0).toLocaleString() },
    { label: "Value in carts", value: formatPrice(carts.reduce((s, c) => s + c.value, 0)) },
    { label: "Abandoned 24h+", value: abandoned.length.toLocaleString(), sub: formatPrice(abandoned.reduce((s, c) => s + c.value, 0)) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Carts &amp; wishlists</h1>
        <p className="text-sm text-neutral-500 mt-1">
          What signed-in customers have in their carts right now, oldest first.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-[#c9a96e]/40 bg-[#c9a96e]/5 px-4 py-3 text-sm">
        <Mail className="h-4 w-4 mt-0.5 text-[#c9a96e] flex-shrink-0" />
        <p className="text-neutral-700">
          Cart reminder emails (at 24h and 48h) aren&apos;t switched on yet — they need an email service.
          Carts are already being tracked, so reminders can start as soon as email is connected.
          Guest carts (not signed in) stay in the shopper&apos;s browser and aren&apos;t listed here.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {TILES.map((t) => (
          <div key={t.label} className="bg-white rounded-xl p-5">
            <p className="text-xs text-neutral-500 font-medium">{t.label}</p>
            <p className="text-2xl font-bold tracking-tight mt-2">{t.value}</p>
            {t.sub && <p className="text-xs text-neutral-400 mt-1">{t.sub} at stake</p>}
          </div>
        ))}
      </div>

      {/* Carts */}
      <div className="bg-white rounded-xl overflow-hidden">
        {carts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <ShoppingBag className="h-10 w-10 text-neutral-200 mx-auto mb-3" />
            <p className="font-medium text-sm">No open carts</p>
            <p className="text-xs text-neutral-400 mt-1">
              When signed-in customers add items to their bag, they&apos;ll show up here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#f0f0f0]">
                  {["Customer", "Items", "Qty", "Value", "Last updated", "Status", "Reminders"].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f8f8f8] align-top">
                {carts.map((c) => {
                  const s = status(c.hours, c.cartRemindersOptOut);
                  return (
                    <tr key={c.id} className="hover:bg-[#fafafa] transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium">{c.name || "—"}</p>
                        <a href={`mailto:${c.email}`} className="text-xs text-neutral-400 hover:underline">{c.email}</a>
                      </td>
                      <td className="px-5 py-4">
                        <ul className="space-y-1">
                          {c.items.map((i) => (
                            <li key={i.id} className="text-sm">
                              <Link href={`/product/${i.slug}`} target="_blank" className="hover:underline">{i.name}</Link>
                              <span className="text-xs text-neutral-400">
                                {i.detail ? ` · ${i.detail}` : ""} × {i.quantity}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-5 py-4 text-sm tabular-nums">{c.units}</td>
                      <td className="px-5 py-4 text-sm font-semibold tabular-nums">{formatPrice(c.value)}</td>
                      <td className="px-5 py-4 text-xs text-neutral-500 whitespace-nowrap">
                        {c.cartUpdatedAt ? age(c.hours) : "—"}
                      </td>
                      <td className="px-5 py-4"><Badge variant={s.variant}>{s.label}</Badge></td>
                      <td className="px-5 py-4 text-xs text-neutral-500 whitespace-nowrap">
                        {c.cartRemindersSent > 0
                          ? `${c.cartRemindersSent} sent${c.cartLastRemindedAt ? ` · ${new Date(c.cartLastRemindedAt).toLocaleDateString("en-ZA")}` : ""}`
                          : "None yet"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShoppingBag className="h-4 w-4 text-neutral-400" />
            <h2 className="font-semibold">Most in carts</h2>
          </div>
          {topCarted.length === 0 ? (
            <p className="py-6 text-center text-sm text-neutral-400">Nothing in carts yet.</p>
          ) : (
            <ol className="divide-y divide-[#f0f0f0]">
              {topCarted.map((p, i) => (
                <li key={p.name + i} className="flex items-center gap-3 py-3 text-sm">
                  <span className="w-5 text-neutral-400 tabular-nums">{i + 1}</span>
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className="text-xs text-neutral-400">{p.customers} {p.customers === 1 ? "cart" : "carts"}</span>
                  <span className="font-medium tabular-nums w-16 text-right">{p.units} units</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="bg-white rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Heart className="h-4 w-4 text-neutral-400" />
            <h2 className="font-semibold">Most wishlisted</h2>
          </div>
          {topWishlisted.length === 0 ? (
            <p className="py-6 text-center text-sm text-neutral-400">No wishlist saves yet.</p>
          ) : (
            <ol className="divide-y divide-[#f0f0f0]">
              {topWishlisted.map((p, i) => (
                <li key={p.name + i} className="flex items-center gap-3 py-3 text-sm">
                  <span className="w-5 text-neutral-400 tabular-nums">{i + 1}</span>
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className="font-medium tabular-nums">{p.saves} {p.saves === 1 ? "save" : "saves"}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
