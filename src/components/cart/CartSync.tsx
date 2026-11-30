"use client";

import { useEffect, useRef } from "react";
import { useCartStore } from "@/store/cart";
import { useWishlistStore } from "@/store/wishlist";
import { getSavedCart, syncCart } from "@/lib/customer-actions";

const DEBOUNCE_MS = 1500;

/**
 * For signed-in customers, keeps the browser cart and the saved (database) cart
 * in step: restores a saved cart on a new device, and saves changes so admins
 * can see carts and reminder emails can go out. Renders nothing.
 */
export function CartSync() {
  const signedIn = useWishlistStore((s) => s.signedIn);
  const loadSession = useWishlistStore((s) => s.load);
  const ready = useRef(false);

  // Learn whether someone is signed in (shared with the wishlist hearts).
  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (!signedIn) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const linesOf = (items: ReturnType<typeof useCartStore.getState>["items"]) =>
      items.map((i) => ({ productId: i.productId, variantId: i.variantId ?? null, quantity: i.quantity }));

    (async () => {
      const local = useCartStore.getState().items;
      if (local.length === 0) {
        // Nothing in this browser — bring back what they left on another device.
        const saved = await getSavedCart().catch(() => null);
        if (!cancelled && saved && saved.length > 0) useCartStore.getState().restoreItems(saved);
      } else {
        // This browser's cart wins; the server ignores it if nothing changed.
        await syncCart(linesOf(local)).catch(() => {});
      }
      ready.current = true;
    })();

    const unsubscribe = useCartStore.subscribe((state, prev) => {
      if (!ready.current || state.items === prev.items) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        syncCart(linesOf(useCartStore.getState().items)).catch(() => {});
      }, DEBOUNCE_MS);
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [signedIn]);

  return null;
}
