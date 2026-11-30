import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Heart } from "lucide-react";
import { auth } from "@/lib/auth";
import { getWishlistProducts, toProductCard } from "@/lib/supabase-admin";
import { ProductCard } from "@/components/products/ProductCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Wishlist" };

export default async function WishlistPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login?from=/account/wishlist");

  const products = await getWishlistProducts(session.user.id);

  return (
    <div className="bg-white">
      <section className="bg-[#f8f5f0] px-4 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto">
          <Link href="/account" className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-black mb-6">
            <ArrowLeft className="h-3.5 w-3.5" /> My account
          </Link>
          <p className="text-xs uppercase tracking-[0.2em] text-[#c9a96e] mb-3 font-medium">Saved for later</p>
          <h1 className="text-3xl sm:text-4xl font-light tracking-tight text-[#0a0a0a]">
            My{" "}
            <span className="italic text-[#c9a96e]" style={{ fontFamily: "var(--font-display)" }}>
              wishlist
            </span>
          </h1>
          <p className="text-neutral-500 text-sm mt-2">
            {products.length} {products.length === 1 ? "piece" : "pieces"} saved
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {products.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-14 h-14 rounded-full bg-[#f8f5f0] flex items-center justify-center mx-auto mb-5">
              <Heart className="h-6 w-6 text-[#c9a96e]" />
            </div>
            <h2 className="text-xl font-light tracking-tight">Nothing saved yet</h2>
            <p className="text-sm text-neutral-500 mt-2 max-w-sm mx-auto">
              Tap the heart on any piece you love and it&apos;ll wait for you here.
            </p>
            <Link
              href="/shop"
              className="mt-8 inline-flex items-center gap-2 h-12 px-8 rounded-full bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors"
            >
              Browse the collection <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((p) => (
              <ProductCard key={p.id} {...toProductCard(p)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
