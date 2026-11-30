import { create } from "zustand";
import { getWishlistIds, toggleWishlist } from "@/lib/customer-actions";

interface WishlistStore {
  ids: Set<string>;
  /** null until we've asked the server; then whether a customer is signed in. */
  signedIn: boolean | null;
  load: () => Promise<void>;
  /** Returns "auth" when the visitor needs to sign in first. */
  toggle: (productId: string) => Promise<"added" | "removed" | "auth" | "error">;
}

let loading: Promise<void> | null = null;

export const useWishlistStore = create<WishlistStore>()((set, get) => ({
  ids: new Set(),
  signedIn: null,

  load: () => {
    // Many hearts mount at once — share a single request.
    loading ??= getWishlistIds()
      .then((ids) => set({ ids: new Set(ids ?? []), signedIn: ids !== null }))
      .catch(() => set({ signedIn: false }));
    return loading;
  },

  toggle: async (productId) => {
    if (get().signedIn === false) return "auth";

    // Optimistic update, rolled back if the server says no.
    const had = get().ids.has(productId);
    const flip = (on: boolean) =>
      set((s) => {
        const ids = new Set(s.ids);
        if (on) ids.add(productId);
        else ids.delete(productId);
        return { ids };
      });
    flip(!had);

    const result = await toggleWishlist(productId).catch(() => ({ ok: false as const, reason: "error" as const }));
    if (!result.ok) {
      flip(had);
      if (result.reason === "auth") set({ signedIn: false });
      return result.reason;
    }
    flip(result.wishlisted);
    return result.wishlisted ? "added" : "removed";
  },
}));
