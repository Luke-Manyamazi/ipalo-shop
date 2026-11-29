import { notFound } from "next/navigation";

// Any URL no other route matches lands here, so the 404 renders inside the
// store layout (header, footer, cart) via (store)/not-found.tsx.
export default function CatchAll() {
  notFound();
}
