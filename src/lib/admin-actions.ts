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
