import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 bg-[#f8f5f0]">
      <div className="text-center max-w-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-[#c9a96e] mb-4 font-medium">404</p>
        <h1 className="text-3xl font-light tracking-tight mb-3">Page not found</h1>
        <p className="text-sm text-neutral-500 mb-8">
          The page you&apos;re looking for has moved or doesn&apos;t exist.
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center bg-[#0a0a0a] text-white px-7 py-3 rounded-full text-sm font-medium hover:bg-[#c9a96e] transition-colors"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
