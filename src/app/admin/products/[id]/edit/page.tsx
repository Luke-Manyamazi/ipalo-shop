import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ProductForm } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { variants: { orderBy: { id: "asc" } } } }),
    db.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  if (!product) notFound();

  const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

  return (
    <ProductForm
      categories={categories}
      productId={product.id}
      initial={{
        name: product.name,
        description: product.description,
        price: str(product.price),
        comparePrice: str(product.comparePrice),
        sku: str(product.sku),
        weight: str(product.weight),
        categoryId: product.categoryId,
        tags: product.tags.join(", "),
        featured: product.featured,
        active: product.active,
        images: product.images,
        variants: product.variants.map((v) => ({
          id: v.id,
          size: v.size ?? "",
          color: v.color ?? "",
          stock: String(v.stock),
          sku: v.sku ?? "",
          price: str(v.price),
        })),
      }}
    />
  );
}
