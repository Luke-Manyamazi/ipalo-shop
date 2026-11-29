import { db } from "@/lib/db";
import { ProductForm } from "@/components/admin/ProductForm";

async function getCategories() {
  try {
    return await db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  } catch {
    return [];
  }
}

export default async function NewProductPage() {
  const categories = await getCategories();
  return <ProductForm categories={categories} />;
}
