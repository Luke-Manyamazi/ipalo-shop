import Link from "next/link";
import { Plus, Tag, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { createCategory, deleteCategory } from "@/lib/admin-actions";

async function getCategories() {
  try {
    return await db.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    });
  } catch {
    return [];
  }
}

export default async function AdminCategoriesPage() {
  const categories = await getCategories();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <p className="text-sm text-neutral-500 mt-1">{categories.length} categories</p>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        {/* List */}
        <div className="bg-white rounded-xl overflow-hidden">
          {categories.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Tag className="h-10 w-10 text-neutral-200 mx-auto mb-3" />
              <p className="font-medium text-sm">No categories yet</p>
              <p className="text-xs text-neutral-400 mt-1">Add your first one using the form.</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#f0f0f0]">
                  {["Category", "Slug", "Products", ""].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f8f8f8]">
                {categories.map((cat) => {
                  const count = cat._count.products;
                  return (
                    <tr key={cat.id} className="hover:bg-[#fafafa] transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium">{cat.name}</p>
                        {cat.description && (
                          <p className="text-xs text-neutral-400 mt-0.5 line-clamp-1">{cat.description}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs font-mono text-neutral-500">{cat.slug}</td>
                      <td className="px-5 py-4 text-sm">
                        <Link href={`/shop?category=${cat.slug}`} className="hover:underline">
                          {count}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <form action={deleteCategory}>
                          <input type="hidden" name="id" value={cat.id} />
                          <button
                            type="submit"
                            disabled={count > 0}
                            title={count > 0 ? "Move or remove its products first" : "Delete category"}
                            aria-label={`Delete ${cat.name}`}
                            className="p-2 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-neutral-400 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Create */}
        <form action={createCategory} className="bg-white rounded-xl p-5 space-y-4">
          <h2 className="font-semibold">New category</h2>
          <div className="space-y-1.5">
            <label htmlFor="name" className="text-xs font-medium text-neutral-600">Name</label>
            <input
              id="name"
              name="name"
              required
              placeholder="e.g. Summer Collection"
              className="w-full h-10 rounded-lg border border-[#e5e5e5] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="description" className="text-xs font-medium text-neutral-600">Description (optional)</label>
            <textarea
              id="description"
              name="description"
              rows={3}
              className="w-full rounded-lg border border-[#e5e5e5] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black resize-none"
            />
          </div>
          <button
            type="submit"
            className="w-full h-10 rounded-lg bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors inline-flex items-center justify-center gap-1"
          >
            <Plus className="h-4 w-4" /> Add category
          </button>
          <p className="text-[11px] text-neutral-400">
            Categories with products can&apos;t be deleted until their products are moved.
          </p>
        </form>
      </div>
    </div>
  );
}
