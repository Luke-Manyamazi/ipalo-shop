"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 bg-[#f8f5f0]">
      <div className="text-center max-w-sm">
        <h1 className="text-3xl font-light tracking-tight mb-3">Something went wrong</h1>
        <p className="text-sm text-neutral-500 mb-8">
          Sorry about that. Please try again — if it keeps happening, email hello@ipalo.co.za.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            type="button"
            onClick={() => unstable_retry()}
            className="bg-[#0a0a0a] text-white px-7 py-3 rounded-full text-sm font-medium hover:bg-[#c9a96e] transition-colors"
          >
            Try again
          </button>
          <Link href="/" className="px-7 py-3 rounded-full text-sm font-medium border border-[#e5e5e5] hover:border-black">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
