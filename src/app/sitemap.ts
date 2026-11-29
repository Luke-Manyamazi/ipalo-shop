import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase-admin";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://ipalo-shop.vercel.app";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = ["", "/shop", "/about", "/contact", "/faq", "/shipping", "/returns", "/sizing", "/track-order", "/privacy", "/terms"].map(
    (path) => ({ url: `${APP_URL}${path}`, changeFrequency: "weekly" as const, priority: path === "" ? 1 : 0.6 })
  );

  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase.from("products").select("slug, updatedAt").eq("active", true),
    supabase.from("categories").select("slug"),
  ]);

  return [
    ...staticPages,
    ...(categories ?? []).map((c: { slug: string }) => ({
      url: `${APP_URL}/shop?category=${c.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...(products ?? []).map((p: { slug: string; updatedAt: string }) => ({
      url: `${APP_URL}/product/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
