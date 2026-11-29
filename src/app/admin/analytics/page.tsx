import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_CONFIG, type OrderStatusKey } from "@/lib/admin-config";

const DAYS = 30;

function dayKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

async function getAnalytics() {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (DAYS - 1));

  try {
    const [paidOrders, statusGroups, newCustomers, topItems] = await Promise.all([
      db.order.findMany({
        where: { paymentStatus: "PAID", createdAt: { gte: since } },
        select: { total: true, createdAt: true },
      }),
      db.order.groupBy({ by: ["status"], _count: { _all: true } }),
      db.user.count({ where: { role: "CUSTOMER", createdAt: { gte: since } } }),
      db.orderItem.groupBy({
        by: ["productId", "name"],
        where: { order: { paymentStatus: "PAID" } },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
    ]);

    // Bucket revenue by day, including empty days so the axis is continuous.
    const byDay = new Map<string, { revenue: number; orders: number }>();
    for (let i = 0; i < DAYS; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      byDay.set(dayKey(d), { revenue: 0, orders: 0 });
    }
    for (const o of paidOrders) {
      const bucket = byDay.get(dayKey(new Date(o.createdAt)));
      if (bucket) {
        bucket.revenue += Number(o.total);
        bucket.orders += 1;
      }
    }

    const revenue = paidOrders.reduce((s, o) => s + Number(o.total), 0);
    return {
      revenue,
      orders: paidOrders.length,
      aov: paidOrders.length ? revenue / paidOrders.length : 0,
      newCustomers,
      daily: [...byDay.entries()].map(([date, v]) => ({ date, ...v })),
      statusCounts: statusGroups.map((g) => ({ status: g.status as OrderStatusKey, count: g._count._all })),
      topProducts: topItems.map((t) => ({ name: t.name, units: t._sum.quantity ?? 0 })),
    };
  } catch {
    return { revenue: 0, orders: 0, aov: 0, newCustomers: 0, daily: [], statusCounts: [], topProducts: [] };
  }
}

export default async function AdminAnalyticsPage() {
  const data = await getAnalytics();
  const max = Math.max(...data.daily.map((d) => d.revenue), 0);
  const totalStatus = data.statusCounts.reduce((s, x) => s + x.count, 0);

  const TILES = [
    { label: "Revenue", value: formatPrice(data.revenue) },
    { label: "Paid orders", value: data.orders.toLocaleString() },
    { label: "Avg. order value", value: formatPrice(data.aov) },
    { label: "New customers", value: data.newCustomers.toLocaleString() },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-neutral-500 mt-1">Last {DAYS} days · paid orders only</p>
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {TILES.map((t) => (
          <div key={t.label} className="bg-white rounded-xl p-5">
            <p className="text-xs text-neutral-500 font-medium">{t.label}</p>
            <p className="text-2xl font-bold tracking-tight mt-2">{t.value}</p>
          </div>
        ))}
      </div>

      {/* Daily revenue */}
      <section className="bg-white rounded-xl p-6">
        <h2 className="font-semibold">Daily revenue</h2>
        {max === 0 ? (
          <p className="py-16 text-center text-sm text-neutral-400">
            No paid orders in the last {DAYS} days yet.
          </p>
        ) : (
          <>
            <div className="relative mt-6 h-56">
              {/* Recessive gridlines */}
              {[1, 0.5].map((f) => (
                <div key={f} className="absolute inset-x-0 border-t border-[#f0f0f0]" style={{ bottom: `${f * 100}%` }}>
                  <span className="absolute -top-2.5 left-0 bg-white pr-2 text-[10px] text-neutral-400">
                    {formatPrice(max * f)}
                  </span>
                </div>
              ))}
              <div className="absolute inset-0 flex items-end gap-[2px] border-b border-[#e5e5e5]">
                {data.daily.map((d) => (
                  <div key={d.date} className="group relative flex-1 h-full flex items-end">
                    <div
                      className="w-full rounded-t-[4px] bg-[#0a0a0a] group-hover:bg-[#c9a96e] transition-colors"
                      style={{ height: d.revenue ? `${Math.max((d.revenue / max) * 100, 1.5)}%` : 0 }}
                    />
                    {/* Tooltip */}
                    <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10 whitespace-nowrap rounded-lg bg-black px-3 py-2 text-xs text-white shadow-lg">
                      <p className="text-white/60">
                        {new Date(d.date).toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" })}
                      </p>
                      <p className="font-semibold">{formatPrice(d.revenue)}</p>
                      <p className="text-white/60">{d.orders} {d.orders === 1 ? "order" : "orders"}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-between mt-2 text-[10px] text-neutral-400">
              <span>{new Date(data.daily[0].date).toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}</span>
              <span>Today</span>
            </div>
          </>
        )}
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Orders by status */}
        <section className="bg-white rounded-xl p-6">
          <h2 className="font-semibold mb-4">Orders by status</h2>
          {totalStatus === 0 ? (
            <p className="py-8 text-center text-sm text-neutral-400">No orders yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.statusCounts
                .sort((a, b) => b.count - a.count)
                .map(({ status, count }) => {
                  const cfg = ORDER_STATUS_CONFIG[status] ?? ORDER_STATUS_CONFIG.PENDING;
                  return (
                    <li key={status} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <Badge variant={cfg.variant}>{cfg.label}</Badge>
                        <span className="font-medium tabular-nums">
                          {count} <span className="text-neutral-400 font-normal">· {Math.round((count / totalStatus) * 100)}%</span>
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#f8f5f0] overflow-hidden">
                        <div className="h-full rounded-full bg-[#0a0a0a]" style={{ width: `${(count / totalStatus) * 100}%` }} />
                      </div>
                    </li>
                  );
                })}
            </ul>
          )}
        </section>

        {/* Top products */}
        <section className="bg-white rounded-xl p-6">
          <h2 className="font-semibold mb-4">Top sellers</h2>
          {data.topProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-neutral-400">No sales yet.</p>
          ) : (
            <ol className="divide-y divide-[#f0f0f0]">
              {data.topProducts.map((p, i) => (
                <li key={p.name} className="flex items-center gap-3 py-3 text-sm">
                  <span className="w-5 text-neutral-400 tabular-nums">{i + 1}</span>
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className="font-medium tabular-nums">{p.units} sold</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
