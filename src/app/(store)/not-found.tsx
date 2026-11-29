import Link from "next/link";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { ProductCard } from "@/components/products/ProductCard";
import { getCategories, getFeaturedProducts, toProductCard } from "@/lib/supabase-admin";

export const metadata = { title: "Page not found" };

export default async function StoreNotFound() {
  const [categories, featured] = await Promise.all([getCategories(), getFeaturedProducts(4)]);

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#f8f5f0] px-4 py-24 sm:py-32 text-center">
        {/* Oversized watermark */}
        <span
          aria-hidden
          className="pointer-events-none select-none absolute inset-0 flex items-center justify-center text-[38vw] sm:text-[26vw] leading-none italic text-[#c9a96e]/10"
          style={{ fontFamily: "var(--font-display)" }}
        >
          404
        </span>

        <div className="relative max-w-2xl mx-auto">
          <p className="text-xs uppercase tracking-[0.2em] text-[#c9a96e] mb-6 font-medium">
            Page not found
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-light tracking-tight text-[#0a0a0a] leading-tight">
            This gift seems to have{" "}
            <span className="italic text-[#c9a96e]" style={{ fontFamily: "var(--font-display)" }}>
              wandered off
            </span>
          </h1>
          <p className="mt-6 text-base sm:text-lg font-light text-neutral-600 leading-relaxed">
            The page you&apos;re looking for has moved, sold out, or never existed.
            But there&apos;s plenty more worth keeping.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/shop"
              className="group inline-flex items-center gap-2 h-12 px-8 rounded-full bg-black text-white text-sm font-medium tracking-wide hover:bg-neutral-800 transition-colors"
            >
              Shop the collection
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 h-12 px-8 rounded-full border border-black/15 text-sm font-medium tracking-wide hover:border-black transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back home
            </Link>
          </div>

          {categories.length > 0 && (
            <div className="mt-10">
              <p className="text-xs text-neutral-500 mb-3">Or jump straight to</p>
              <div className="flex flex-wrap justify-center gap-2">
                {categories.map((c) => (
                  <Link
                    key={c.id}
                    href={`/shop?category=${c.slug}`}
                    className="px-4 py-2 rounded-full bg-white text-sm text-neutral-700 hover:bg-black hover:text-white transition-colors shadow-[0_1px_0_rgba(0,0,0,0.04)]"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Suggestions */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#c9a96e] mb-2 font-medium">Picked for you</p>
              <h2 className="text-2xl sm:text-3xl font-light tracking-tight">You might love these</h2>
            </div>
            <Link href="/shop" className="hidden sm:inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-black transition-colors">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {featured.map((p) => (
              <ProductCard key={p.id} {...toProductCard(p)} />
            ))}
          </div>
        </section>
      )}

      {/* Help strip */}
      <section className="border-t border-neutral-100 px-4 py-10 text-center text-sm text-neutral-500">
        Looking for an order?{" "}
        <Link href="/track-order" className="text-black underline underline-offset-4">Track it here</Link>
        {" "}· Need a hand?{" "}
        <Link href="/contact" className="text-black underline underline-offset-4">Contact us</Link>
      </section>
    </div>
  );
}
