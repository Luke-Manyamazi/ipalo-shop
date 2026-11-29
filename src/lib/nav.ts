/**
 * Shop links shared by the header dropdown, mobile menu and footer.
 * Category slugs must match the `categories` table (see /admin/categories).
 */
export const SHOP_LINKS = [
  { href: "/shop?sort=newest", label: "New Arrivals" },
  { href: "/shop?category=kids-baby", label: "Kids & Baby" },
  { href: "/shop?category=women", label: "Women" },
  { href: "/shop?category=men", label: "Men" },
  { href: "/shop?category=accessories", label: "Accessories" },
  { href: "/shop?category=gift-sets", label: "Gift Sets" },
  { href: "/shop?sale=1", label: "Sale" },
] as const;
