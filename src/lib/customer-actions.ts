"use server";

/**
 * Wishlist + saved-cart actions for signed-in customers.
 *
 * Uses the Supabase service-role client (works on Vercel, unlike direct Prisma
 * connections). Every action derives the user from the session — never from
 * the request — so customers can only touch their own data.
 */
import { randomUUID } from "crypto";
import { auth } from "@/lib/auth";
import { supabase } from "@/lib/supabase-admin";

async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

// ─── WISHLIST ────────────────────────────────────────────────────────────────

/** Product ids on the user's wishlist, or null when not signed in. */
export async function getWishlistIds(): Promise<string[] | null> {
  const userId = await currentUserId();
  if (!userId) return null;
  const { data, error } = await supabase.from("wishlist_items").select("productId").eq("userId", userId);
  if (error) {
    console.error("getWishlistIds:", error.message);
    return [];
  }
  return (data ?? []).map((r: { productId: string }) => r.productId);
}

export async function toggleWishlist(
  productId: string
): Promise<{ ok: true; wishlisted: boolean } | { ok: false; reason: "auth" | "error" }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, reason: "auth" };
  if (!productId) return { ok: false, reason: "error" };

  const { data: existing } = await supabase
    .from("wishlist_items")
    .select("id")
    .eq("userId", userId)
    .eq("productId", productId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("wishlist_items").delete().eq("id", existing.id);
    return error ? { ok: false, reason: "error" } : { ok: true, wishlisted: false };
  }

  const { error } = await supabase
    .from("wishlist_items")
    .insert({ id: randomUUID(), userId, productId });
  return error ? { ok: false, reason: "error" } : { ok: true, wishlisted: true };
}

// ─── SAVED CART ──────────────────────────────────────────────────────────────

export interface CartLine {
  productId: string;
  variantId?: string | null;
  quantity: number;
}

const key = (l: CartLine) => `${l.productId}:${l.variantId ?? ""}:${l.quantity}`;

/**
 * Mirror the browser cart to the database so admins can see it and reminder
 * emails can be sent. Only resets the reminder clock when the cart actually
 * changed, so simply revisiting the site doesn't postpone reminders forever.
 */
export async function syncCart(lines: CartLine[]): Promise<{ ok: boolean }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false };

  const clean = (lines ?? [])
    .filter((l) => l?.productId && Number.isInteger(l.quantity) && l.quantity > 0)
    .slice(0, 100);

  const { data: current, error: readErr } = await supabase
    .from("cart_items")
    .select("productId, variantId, quantity")
    .eq("userId", userId);
  if (readErr) {
    console.error("syncCart read:", readErr.message);
    return { ok: false };
  }

  const before = (current ?? []).map(key).sort().join("|");
  const after = clean.map(key).sort().join("|");
  if (before === after) return { ok: true };

  const { error: delErr } = await supabase.from("cart_items").delete().eq("userId", userId);
  if (delErr) {
    console.error("syncCart delete:", delErr.message);
    return { ok: false };
  }

  const now = new Date().toISOString();
  if (clean.length > 0) {
    const { error: insErr } = await supabase.from("cart_items").insert(
      clean.map((l) => ({
        id: randomUUID(),
        userId,
        productId: l.productId,
        variantId: l.variantId || null,
        quantity: l.quantity,
        updatedAt: now,
      }))
    );
    if (insErr) {
      console.error("syncCart insert:", insErr.message);
      return { ok: false };
    }
  }

  await supabase
    .from("users")
    .update({
      cartUpdatedAt: clean.length > 0 ? now : null,
      cartRemindersSent: 0,
      cartLastRemindedAt: null,
    })
    .eq("id", userId);

  return { ok: true };
}

export interface SavedCartItem {
  productId: string;
  variantId?: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  size?: string;
  color?: string;
  quantity: number;
  stock: number;
}

/** The user's saved cart with current product details, to restore on another device. */
export async function getSavedCart(): Promise<SavedCartItem[] | null> {
  const userId = await currentUserId();
  if (!userId) return null;

  const { data, error } = await supabase
    .from("cart_items")
    .select(
      "quantity, productId, variantId, product:products(name, slug, price, images, active), variant:product_variants(size, color, stock, price)"
    )
    .eq("userId", userId);
  if (error) {
    console.error("getSavedCart:", error.message);
    return [];
  }

  type Row = {
    quantity: number;
    productId: string;
    variantId: string | null;
    product: { name: string; slug: string; price: string; images: string[]; active: boolean } | null;
    variant: { size: string | null; color: string | null; stock: number; price: string | null } | null;
  };

  return (data as unknown as Row[])
    .filter((r) => r.product?.active)
    .map((r) => ({
      productId: r.productId,
      variantId: r.variantId ?? undefined,
      name: r.product!.name,
      slug: r.product!.slug,
      image: r.product!.images?.[0] || "/logo-tee.png",
      price: Number(r.variant?.price ?? r.product!.price),
      size: r.variant?.size ?? undefined,
      color: r.variant?.color ?? undefined,
      stock: r.variant?.stock ?? 99,
      quantity: Math.min(r.quantity, r.variant?.stock ?? r.quantity),
    }))
    .filter((i) => i.quantity > 0);
}
