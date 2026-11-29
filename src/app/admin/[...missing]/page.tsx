import { notFound } from "next/navigation";

// Unknown /admin/* URLs render admin/not-found.tsx inside the admin layout
// (sidebar + auth check) instead of the customer-facing 404.
export default function AdminCatchAll() {
  notFound();
}
