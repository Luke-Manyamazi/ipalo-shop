"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { useWishlistStore } from "@/store/wishlist";

interface Props {
  productId: string;
  productName?: string;
  /** "card": small round button on product cards. "detail": square button beside Add to Bag. */
  variant?: "card" | "detail";
  className?: string;
}

export function WishlistButton({ productId, productName, variant = "card", className }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { ids, load, toggle } = useWishlistStore();
  const [busy, setBusy] = useState(false);
  const active = ids.has(productId);

  useEffect(() => {
    load();
  }, [load]);

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    const result = await toggle(productId);
    setBusy(false);

    if (result === "auth") {
      toast("Sign in to save items to your wishlist");
      router.push(`/auth/login?from=${encodeURIComponent(pathname)}`);
    } else if (result === "added") {
      toast.success(productName ? `${productName} saved to your wishlist` : "Saved to your wishlist");
    } else if (result === "removed") {
      toast(productName ? `${productName} removed from your wishlist` : "Removed from your wishlist");
      if (pathname === "/account/wishlist") router.refresh();
    } else {
      toast.error("Couldn't update your wishlist. Please try again.");
    }
  };

  const label = active ? "Remove from wishlist" : "Save to wishlist";
  const icon = (
    <Heart
      className={cn(variant === "card" ? "h-3.5 w-3.5" : "h-5 w-5", active && "fill-[#c9a96e] text-[#c9a96e]")}
      strokeWidth={1.75}
    />
  );

  if (variant === "detail") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-pressed={active}
        title={label}
        className={cn(
          "p-3 border rounded-md transition-all hover:border-black hover:bg-[#f8f5f0]",
          active ? "border-[#c9a96e]" : "border-[#e5e5e5]",
          className
        )}
      >
        {icon}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "absolute top-2.5 right-2.5 p-2 bg-white rounded-full shadow-sm transition-all duration-200 hover:scale-110 active:scale-95",
        // Always visible once saved; otherwise revealed on hover (and always on touch screens).
        active ? "opacity-100" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100",
        className
      )}
    >
      {icon}
    </button>
  );
}
