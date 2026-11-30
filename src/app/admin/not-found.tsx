import Link from "next/link";
import {
  ArrowLeft,
  LayoutDashboard,
  Package,
  ShoppingCart,
  ShoppingBag,
  Users,
  Tag,
  TrendingUp,
  Settings,
} from "lucide-react";

const DESTINATIONS = [
  { href: "/admin/orders", label: "Orders", desc: "Process & track orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", desc: "Manage inventory", icon: Package },
  { href: "/admin/carts", label: "Carts", desc: "Open & abandoned carts", icon: ShoppingBag },
  { href: "/admin/customers", label: "Customers", desc: "Who's buying", icon: Users },
  { href: "/admin/categories", label: "Categories", desc: "Organise the catalogue", icon: Tag },
  { href: "/admin/analytics", label: "Analytics", desc: "Revenue & top sellers", icon: TrendingUp },
  { href: "/admin/settings", label: "Settings", desc: "Store & delivery", icon: Settings },
];

export default function AdminNotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center py-12">
      <div className="relative">
        <span
          aria-hidden
          className="block text-[120px] sm:text-[160px] leading-none italic text-[#c9a96e]/25 select-none"
          style={{ fontFamily: "var(--font-display)" }}
        >
          404
        </span>
      </div>

      <h1 className="mt-2 text-2xl font-semibold tracking-tight">This admin page doesn&apos;t exist</h1>
      <p className="mt-2 text-sm text-neutral-500 max-w-md">
        The link may be outdated, or this section hasn&apos;t been built yet. Pick up where you left off below.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors"
        >
          <LayoutDashboard className="h-4 w-4" />
          Go to dashboard
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg border border-[#e5e5e5] bg-white text-sm font-medium hover:border-black transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          View storefront
        </Link>
      </div>

      <div className="mt-10 w-full max-w-3xl grid grid-cols-2 sm:grid-cols-3 gap-3 text-left">
        {DESTINATIONS.map((d) => (
          <Link
            key={d.href}
            href={d.href}
            className="group bg-white rounded-xl p-4 hover:shadow-md transition-shadow"
          >
            <div className="inline-flex p-1.5 bg-[#f8f5f0] rounded-lg group-hover:bg-black group-hover:text-white transition-colors">
              <d.icon className="h-4 w-4" />
            </div>
            <p className="mt-3 text-sm font-semibold">{d.label}</p>
            <p className="text-xs text-neutral-500 mt-0.5">{d.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
