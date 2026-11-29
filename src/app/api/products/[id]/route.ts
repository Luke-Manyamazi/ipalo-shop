import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getAdminSession } from "@/lib/admin";

interface VariantInput {
  id?: string;
  size?: string | null;
  color?: string | null;
  stock?: number;
  sku?: string | null;
  price?: number | null;
}

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Ctx) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const data = await req.json();
    const { name, description, price, comparePrice, sku, weight, categoryId, tags, images, featured, active } = data;
    const variants: VariantInput[] = Array.isArray(data.variants) ? data.variants : [];

    if (!name || !description || !price || !categoryId) {
      return NextResponse.json({ error: "Name, description, price and category are required" }, { status: 400 });
    }

    const existing = await db.product.findUnique({
      where: { id },
      include: { variants: { include: { _count: { select: { orderItems: true } } } } },
    });
    if (!existing) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const keepIds = new Set(variants.map((v) => v.id).filter(Boolean) as string[]);
    const removed = existing.variants.filter((v) => !keepIds.has(v.id));

    const product = await db.$transaction(async (tx) => {
      // Variants that appear on past orders can't be deleted — zero their stock instead.
      for (const v of removed) {
        if (v._count.orderItems > 0) {
          await tx.productVariant.update({ where: { id: v.id }, data: { stock: 0 } });
        } else {
          await tx.cartItem.deleteMany({ where: { variantId: v.id } });
          await tx.productVariant.delete({ where: { id: v.id } });
        }
      }

      for (const v of variants) {
        const values = {
          size: v.size || null,
          color: v.color || null,
          stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
          sku: v.sku || null,
          price: v.price || null,
        };
        if (v.id && existing.variants.some((ev) => ev.id === v.id)) {
          await tx.productVariant.update({ where: { id: v.id }, data: values });
        } else {
          await tx.productVariant.create({ data: { ...values, productId: id } });
        }
      }

      return tx.product.update({
        where: { id },
        data: {
          name,
          description,
          price,
          comparePrice: comparePrice || null,
          sku: sku || null,
          weight: weight || null,
          categoryId,
          tags: tags || [],
          images: images || [],
          featured: Boolean(featured),
          active: active !== undefined ? Boolean(active) : true,
        },
        include: { category: true, variants: true },
      });
    });

    revalidatePath("/shop");
    revalidatePath(`/product/${product.slug}`);
    return NextResponse.json(product);
  } catch (error) {
    console.error("Update product error:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const orderCount = await db.orderItem.count({ where: { productId: id } });
    if (orderCount > 0) {
      // Keep order history intact: hide the product instead of deleting it.
      await db.product.update({ where: { id }, data: { active: false, featured: false } });
      revalidatePath("/shop");
      return NextResponse.json({ archived: true });
    }

    await db.$transaction([
      db.cartItem.deleteMany({ where: { productId: id } }),
      db.review.deleteMany({ where: { productId: id } }),
      db.product.delete({ where: { id } }),
    ]);
    revalidatePath("/shop");
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete product error:", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
