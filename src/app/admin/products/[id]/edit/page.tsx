import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ProductForm } from "@/components/admin/ProductForm";

interface Props {
  params: Promise<{ id: string }>;
}

async function getData(id: string) {
  try {
    const [product, categories] = await Promise.all([
      db.product.findUnique({ where: { id }, include: { variants: true } }),
      db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    ]);
    return { product, categories };
  } catch {
    return { product: null, categories: [] };
  }
}

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  const { product, categories } = await getData(id);
  if (!product) notFound();

  return (
    <ProductForm
      categories={categories}
      initial={{
        id: product.id,
        slug: product.slug,
        name: product.name,
        description: product.description,
        price: product.price.toString(),
        comparePrice: product.comparePrice?.toString() ?? "",
        sku: product.sku ?? "",
        weight: product.weight?.toString() ?? "",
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
          price: v.price?.toString() ?? "",
        })),
      }}
    />
  );
}
