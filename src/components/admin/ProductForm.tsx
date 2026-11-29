"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Upload, ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { uploadImage } from "@/lib/supabase";
import { updateProduct, type ProductPayload } from "@/lib/admin-actions";
import toast from "react-hot-toast";

interface VariantRow {
  id?: string;
  size: string;
  color: string;
  stock: string;
  sku: string;
  price: string;
}

export interface ProductFormInitial {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: string;
  comparePrice: string;
  sku: string;
  weight: string;
  categoryId: string;
  tags: string;
  featured: boolean;
  active: boolean;
  images: string[];
  variants: VariantRow[];
}

interface Props {
  categories: { id: string; name: string }[];
  /** Present when editing an existing product. */
  initial?: ProductFormInitial;
}

const SIZE_OPTIONS = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "One Size"];
const COLOR_OPTIONS = ["White", "Black", "Grey", "Navy", "Cream", "Natural"];

/** Keep any existing value selectable even if it isn't one of the presets. */
function withCurrent(presets: string[], rows: VariantRow[], key: "size" | "color") {
  const extra = rows.map((r) => r[key]).filter((v) => v && !presets.includes(v));
  return [...presets, ...new Set(extra)].map((v) => ({ value: v, label: v }));
}

export function ProductForm({ categories, initial }: Props) {
  const router = useRouter();
  const isEdit = Boolean(initial);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [form, setForm] = useState({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    price: initial?.price ?? "",
    comparePrice: initial?.comparePrice ?? "",
    sku: initial?.sku ?? "",
    weight: initial?.weight ?? "",
    categoryId: initial?.categoryId ?? "",
    tags: initial?.tags ?? "",
    featured: initial?.featured ?? false,
    active: initial?.active ?? true,
  });

  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [variants, setVariants] = useState<VariantRow[]>(
    initial?.variants.length
      ? initial.variants
      : [
          { size: "S", color: "White", stock: "10", sku: "", price: "" },
          { size: "M", color: "White", stock: "10", sku: "", price: "" },
          { size: "L", color: "White", stock: "10", sku: "", price: "" },
        ]
  );

  const sizeOptions = withCurrent(SIZE_OPTIONS, variants, "size");
  const colorOptions = withCurrent(COLOR_OPTIONS, variants, "color");

  const updateForm = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const updateVariant = (index: number, field: string, value: string) =>
    setVariants((prev) => prev.map((v, i) => (i === index ? { ...v, [field]: value } : v)));

  const addVariant = () =>
    setVariants((prev) => [...prev, { size: "S", color: "White", stock: "5", sku: "", price: "" }]);

  const removeVariant = (index: number) => setVariants((prev) => prev.filter((_, i) => i !== index));

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadImage(file, "products");
      if (url) setImages((prev) => [...prev, url]);
      else toast.error("Failed to upload image");
    } finally {
      setUploadingImage(false);
    }
  };

  const buildPayload = (activeOverride?: boolean): ProductPayload => ({
    name: form.name.trim(),
    description: form.description.trim(),
    price: parseFloat(form.price),
    comparePrice: form.comparePrice ? parseFloat(form.comparePrice) : null,
    sku: form.sku.trim() || null,
    weight: form.weight ? parseFloat(form.weight) : null,
    categoryId: form.categoryId,
    tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
    images,
    featured: form.featured,
    active: activeOverride ?? form.active,
    variants: variants.map((v) => ({
      id: v.id,
      size: v.size || null,
      color: v.color || null,
      stock: parseInt(v.stock) || 0,
      sku: v.sku || null,
      price: v.price ? parseFloat(v.price) : null,
    })),
  });

  const save = async (activeOverride?: boolean) => {
    if (!form.categoryId) {
      toast.error("Please choose a category");
      return;
    }
    setLoading(true);
    try {
      const payload = buildPayload(activeOverride);
      if (initial) {
        const result = await updateProduct(initial.id, payload);
        if (!result.ok) throw new Error(result.error);
        toast.success("Product updated");
        router.push("/admin/products");
        router.refresh();
      } else {
        const res = await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Failed to create product");
        toast.success("Product created!");
        router.push("/admin/products");
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="space-y-6 max-w-4xl"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/admin/products" className="p-2 hover:bg-[#e8e0d4] rounded-lg transition-colors" aria-label="Back to products">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight truncate">
            {isEdit ? `Edit ${initial!.name}` : "New Product"}
          </h1>
          {isEdit && (
            <Link
              href={`/product/${initial!.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-black mt-1"
            >
              View in store <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>
        <div className="flex gap-3">
          <Button type="button" variant="outline" disabled={loading} onClick={() => save(false)}>
            Save as Draft
          </Button>
          <Button type="submit" loading={loading}>
            {isEdit ? "Save Changes" : "Publish Product"}
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <div className="bg-white rounded-xl p-6 space-y-4">
            <h2 className="font-semibold">Basic Information</h2>
            <Input
              label="Product Name"
              value={form.name}
              onChange={(e) => updateForm("name", e.target.value)}
              placeholder="e.g. ipalo Classic Logo Tee"
              required
            />
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-black mb-1.5">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                id="description"
                value={form.description}
                onChange={(e) => updateForm("description", e.target.value)}
                rows={5}
                required
                className="w-full px-3 py-2 text-sm border border-[#e5e5e5] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-black resize-none"
                placeholder="Describe the product — materials, fit, care instructions..."
              />
            </div>
            <Input
              label="Tags (comma-separated)"
              value={form.tags}
              onChange={(e) => updateForm("tags", e.target.value)}
              placeholder="classic, tee, logo, cotton"
            />
          </div>

          {/* Images */}
          <div className="bg-white rounded-xl p-6">
            <h2 className="font-semibold mb-4">Product Images</h2>
            <div className="grid grid-cols-3 gap-3 mb-3">
              {images.map((img, i) => (
                <div key={img + i} className="relative aspect-square rounded-lg overflow-hidden bg-[#f8f5f0]">
                  <Image src={img} alt={`Product image ${i + 1}`} fill sizes="200px" className="object-cover" />
                  {i === 0 && (
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px]">Cover</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-md"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <label className="aspect-square rounded-lg border-2 border-dashed border-[#e5e5e5] flex flex-col items-center justify-center cursor-pointer hover:border-black transition-colors">
                {uploadingImage ? (
                  <div className="animate-spin w-5 h-5 border-2 border-black border-t-transparent rounded-full" />
                ) : (
                  <>
                    <Upload className="h-5 w-5 text-neutral-400 mb-1" />
                    <span className="text-xs text-neutral-400">Upload</span>
                  </>
                )}
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
            </div>
            <p className="text-xs text-neutral-400">First image is the cover. Recommended: 800×1000px, JPG or PNG.</p>
          </div>

          {/* Variants */}
          <div className="bg-white rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold">Variants</h2>
              <Button type="button" variant="outline" size="sm" onClick={addVariant}>
                <Plus className="h-4 w-4 mr-1" />
                Add Variant
              </Button>
            </div>

            <div className="space-y-3">
              {variants.map((variant, i) => (
                <div key={variant.id ?? `new-${i}`} className="grid grid-cols-5 gap-2 items-end">
                  <Select
                    label={i === 0 ? "Size" : ""}
                    value={variant.size}
                    onChange={(e) => updateVariant(i, "size", e.target.value)}
                    options={sizeOptions}
                  />
                  <Select
                    label={i === 0 ? "Color" : ""}
                    value={variant.color}
                    onChange={(e) => updateVariant(i, "color", e.target.value)}
                    options={colorOptions}
                  />
                  <Input
                    label={i === 0 ? "Stock" : ""}
                    type="number"
                    min="0"
                    value={variant.stock}
                    onChange={(e) => updateVariant(i, "stock", e.target.value)}
                    required
                  />
                  <Input
                    label={i === 0 ? "Custom Price" : ""}
                    type="number"
                    min="0"
                    step="0.01"
                    value={variant.price}
                    onChange={(e) => updateVariant(i, "price", e.target.value)}
                    placeholder="Base price"
                  />
                  <button
                    type="button"
                    onClick={() => removeVariant(i)}
                    className="h-10 px-3 text-neutral-400 hover:text-red-500 transition-colors disabled:opacity-30"
                    disabled={variants.length <= 1}
                    aria-label="Remove variant"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            {isEdit && (
              <p className="text-xs text-neutral-400 mt-3">
                Removed variants that already appear in orders are kept with 0 stock so order history stays intact.
              </p>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Pricing */}
          <div className="bg-white rounded-xl p-6 space-y-4">
            <h2 className="font-semibold">Pricing</h2>
            <Input
              label="Base Price (ZAR)"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(e) => updateForm("price", e.target.value)}
              placeholder="280.00"
              required
            />
            <Input
              label="Compare-at Price (ZAR)"
              type="number"
              min="0"
              step="0.01"
              value={form.comparePrice}
              onChange={(e) => updateForm("comparePrice", e.target.value)}
              placeholder="350.00"
              hint="Original price shown crossed out"
            />
          </div>

          {/* Organisation */}
          <div className="bg-white rounded-xl p-6 space-y-4">
            <h2 className="font-semibold">Organisation</h2>
            <Select
              label="Category"
              value={form.categoryId}
              onChange={(e) => updateForm("categoryId", e.target.value)}
              placeholder="Choose a category"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              required
            />
            <Input
              label="SKU"
              value={form.sku}
              onChange={(e) => updateForm("sku", e.target.value)}
              placeholder="IPL-TEE-001"
            />
            <Input
              label="Weight (kg)"
              type="number"
              min="0"
              step="0.01"
              value={form.weight}
              onChange={(e) => updateForm("weight", e.target.value)}
              placeholder="0.30"
              hint="Used for shipping calculations"
            />
          </div>

          {/* Visibility */}
          <div className="bg-white rounded-xl p-6 space-y-3">
            <h2 className="font-semibold">Visibility</h2>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => updateForm("active", e.target.checked)}
                className="h-4 w-4 rounded border-[#e5e5e5] accent-black"
              />
              <span className="text-sm">Active (visible to customers)</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => updateForm("featured", e.target.checked)}
                className="h-4 w-4 rounded border-[#e5e5e5] accent-black"
              />
              <span className="text-sm">Featured on homepage</span>
            </label>
          </div>
        </div>
      </div>
    </form>
  );
}
