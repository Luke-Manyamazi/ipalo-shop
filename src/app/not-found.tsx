import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

// Last-resort 404 (renders without the store header/footer). Most unknown URLs
// are caught earlier by (store)/[...missing] or admin/[...missing].
export default function RootNotFound() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center bg-[#f8f5f0] px-4 py-20 text-center relative overflow-hidden">
      <span
        aria-hidden
        className="pointer-events-none select-none absolute inset-0 flex items-center justify-center text-[40vw] leading-none italic text-[#c9a96e]/10"
        style={{ fontFamily: "var(--font-display)" }}
      >
        404
      </span>

      <div className="relative max-w-xl">
        <Link href="/" className="inline-block mb-10">
          <Image src="/logo-full.png" alt="ipalo" width={200} height={100} className="h-16 w-auto object-contain" />
        </Link>
        <h1 className="text-4xl sm:text-5xl font-light tracking-tight leading-tight">
          This gift seems to have{" "}
          <span className="italic text-[#c9a96e]" style={{ fontFamily: "var(--font-display)" }}>
            wandered off
          </span>
        </h1>
        <p className="mt-5 text-neutral-600 font-light">
          The page you&apos;re looking for has moved or no longer exists.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 h-12 px-8 rounded-full bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors"
          >
            Shop the collection
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center h-12 px-8 rounded-full border border-black/15 text-sm font-medium hover:border-black transition-colors"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
