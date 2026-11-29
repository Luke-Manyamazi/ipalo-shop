import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const [users, totals] = await Promise.all([
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        password: true,
        emailVerified: true,
        createdAt: true,
        _count: { select: { orders: { where: { paymentStatus: "PAID" } } } },
      },
    }),
    db.order.groupBy({
      by: ["userId"],
      where: { paymentStatus: "PAID" },
      _sum: { total: true },
    }),
  ]);
  const spentBy = new Map(totals.map((t) => [t.userId, Number(t._sum.total ?? 0)]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
        <p className="text-sm text-neutral-500 mt-1">{users.length} people</p>
      </div>

      <div className="bg-white rounded-xl overflow-hidden">
        {users.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Users className="h-10 w-10 text-neutral-200 mx-auto mb-3" />
            <p className="font-medium text-sm">No customers yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#f0f0f0]">
                  {["Customer", "Type", "Paid orders", "Total spent", "Joined"].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f8f8f8]">
                {users.map((u) => {
                  const type =
                    u.role !== "CUSTOMER"
                      ? { label: u.role === "SUPER_ADMIN" ? "Super admin" : "Admin", variant: "default" as const }
                      : u.password || u.emailVerified
                        ? { label: "Account", variant: "success" as const }
                        : { label: "Guest", variant: "warning" as const };
                  return (
                    <tr key={u.id} className="hover:bg-[#fafafa]">
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium">{u.name || "—"}</p>
                        <p className="text-xs text-neutral-400">{u.email}{u.phone ? ` · ${u.phone}` : ""}</p>
                      </td>
                      <td className="px-5 py-4"><Badge variant={type.variant}>{type.label}</Badge></td>
                      <td className="px-5 py-4 text-sm">{u._count.orders}</td>
                      <td className="px-5 py-4 text-sm font-medium">{formatPrice(spentBy.get(u.id) ?? 0)}</td>
                      <td className="px-5 py-4 text-xs text-neutral-400">{u.createdAt.toLocaleDateString("en-ZA")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
