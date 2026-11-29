import Link from "next/link";
import { Search, Users } from "lucide-react";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";

interface Props {
  searchParams: Promise<{ q?: string }>;
}

async function getCustomers(q?: string) {
  try {
    const customers = await db.user.findMany({
      where: {
        role: "CUSTOMER",
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { email: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        orders: {
          select: { total: true, paymentStatus: true, createdAt: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    return customers.map((c) => ({
      ...c,
      orderCount: c.orders.length,
      totalSpent: c.orders
        .filter((o) => o.paymentStatus === "PAID")
        .reduce((sum, o) => sum + Number(o.total), 0),
      lastOrder: c.orders[0]?.createdAt ?? null,
    }));
  } catch {
    return [];
  }
}

export default async function AdminCustomersPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const customers = await getCustomers(q?.trim() || undefined);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <p className="text-sm text-neutral-500 mt-1">
            {customers.length} {customers.length === 1 ? "customer" : "customers"}
            {q ? ` matching “${q}”` : ""}
          </p>
        </div>

        <form className="relative w-full sm:w-72" role="search">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search name or email"
            className="w-full h-10 rounded-lg border border-[#e5e5e5] bg-white pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-black"
          />
        </form>
      </div>

      <div className="bg-white rounded-xl overflow-hidden">
        {customers.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Users className="h-10 w-10 text-neutral-200 mx-auto mb-3" />
            <p className="font-medium text-sm">{q ? "No customers match your search" : "No customers yet"}</p>
            <p className="text-xs text-neutral-400 mt-1">
              {q ? (
                <Link href="/admin/customers" className="underline">Clear search</Link>
              ) : (
                "Customers appear here once they create an account."
              )}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#f0f0f0]">
                  {["Customer", "Phone", "Orders", "Total spent", "Last order", "Joined"].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f8f8f8]">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[#fafafa] transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-[#f8f5f0] flex items-center justify-center text-xs font-semibold uppercase">
                          {(c.name || c.email).slice(0, 2)}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{c.name || "—"}</p>
                          <p className="text-xs text-neutral-400">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-neutral-600">{c.phone || "—"}</td>
                    <td className="px-5 py-4 text-sm">{c.orderCount}</td>
                    <td className="px-5 py-4 text-sm font-semibold">{formatPrice(c.totalSpent)}</td>
                    <td className="px-5 py-4 text-xs text-neutral-400">
                      {c.lastOrder ? new Date(c.lastOrder).toLocaleDateString("en-ZA") : "—"}
                    </td>
                    <td className="px-5 py-4 text-xs text-neutral-400">
                      {new Date(c.createdAt).toLocaleDateString("en-ZA")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
