"use server";

import { revalidatePath } from "next/cache";
import { OrderStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify } from "@/lib/utils";
import { EDITABLE_SETTINGS } from "@/lib/admin-config";

/** Every admin mutation re-checks the role — layouts alone don't protect Server Actions. */
async function requireAdmin() {
  const session = await auth();
  const role = session?.user?.role;
  if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
    throw new Error("Not authorised");
  }
}

// ─── ORDERS ──────────────────────────────────────────────────────────────────

export async function updateOrderStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("orderId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !(status in OrderStatus)) return;

  await db.order.update({
    where: { id },
    data: { status: status as OrderStatus },
  });
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/admin");
}

// ─── PRODUCTS ────────────────────────────────────────────────────────────────

export interface ProductPayload {
  name: string;
  description: string;
  price: number;
  comparePrice: number | null;
  sku: string | null;
  weight: number | null;
  categoryId: string;
  tags: string[];
  images: string[];
  featured: boolean;
  active: boolean;
  variants: {
    id?: string;
    size: string | null;
    color: string | null;
    stock: number;
    sku: string | null;
    price: number | null;
  }[];
}

export async function updateProduct(
  id: string,
  data: ProductPayload
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();

  if (!data.name || !data.description || !(data.price > 0) || !data.categoryId) {
    return { ok: false, error: "Name, description, price and category are required" };
  }

  try {
    const existing = await db.product.findUnique({
      where: { id },
      select: { slug: true, variants: { select: { id: true, _count: { select: { orderItems: true } } } } },
    });
    if (!existing) return { ok: false, error: "Product not found" };

    const keptIds = new Set(data.variants.map((v) => v.id).filter(Boolean) as string[]);
    const removed = existing.variants.filter((v) => !keptIds.has(v.id));
    // Variants already in orders can't be deleted without breaking order history.
    const removable = removed.filter((v) => v._count.orderItems === 0).map((v) => v.id);
    const retire = removed.filter((v) => v._count.orderItems > 0).map((v) => v.id);
    const ownIds = new Set(existing.variants.map((v) => v.id));

    await db.$transaction([
      db.product.update({
        where: { id },
        // Slug is left unchanged so existing links and shared URLs keep working.
        data: {
          name: data.name,
          description: data.description,
          price: data.price,
          comparePrice: data.comparePrice,
          sku: data.sku,
          weight: data.weight,
          categoryId: data.categoryId,
          tags: data.tags,
          images: data.images,
          featured: data.featured,
          active: data.active,
        },
      }),
      db.cartItem.deleteMany({ where: { variantId: { in: removable } } }),
      db.productVariant.deleteMany({ where: { id: { in: removable } } }),
      db.productVariant.updateMany({ where: { id: { in: retire } }, data: { stock: 0 } }),
      ...data.variants.map((v) => {
        const fields = { size: v.size, color: v.color, stock: v.stock, sku: v.sku, price: v.price };
        return v.id && ownIds.has(v.id)
          ? db.productVariant.update({ where: { id: v.id }, data: fields })
          : db.productVariant.create({ data: { ...fields, productId: id } });
      }),
    ]);

    revalidatePath("/admin/products");
    revalidatePath(`/product/${existing.slug}`);
    revalidatePath("/shop");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    console.error("updateProduct error:", err);
    const unique = err instanceof Error && err.message.includes("Unique constraint");
    return { ok: false, error: unique ? "That SKU is already used by another product" : "Failed to save product" };
  }
}

// ─── CATEGORIES ──────────────────────────────────────────────────────────────

export async function createCategory(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!name) return;

  const slug = slugify(name);
  const exists = await db.category.findUnique({ where: { slug } });
  if (exists) return;

  await db.category.create({
    data: { name, slug, description: description || null },
  });
  revalidatePath("/admin/categories");
  revalidatePath("/shop");
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  // Never orphan products — only empty categories can be removed.
  const productCount = await db.product.count({ where: { categoryId: id } });
  if (productCount > 0) return;

  await db.category.delete({ where: { id } });
  revalidatePath("/admin/categories");
  revalidatePath("/shop");
}

// ─── SETTINGS ────────────────────────────────────────────────────────────────

export async function saveSettings(formData: FormData) {
  await requireAdmin();

  await db.$transaction(
    EDITABLE_SETTINGS.map((key) => {
      const value = String(formData.get(key) ?? "").trim();
      return db.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    })
  );
  revalidatePath("/admin/settings");
}
