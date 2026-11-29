import { auth } from "@/lib/auth";

/** Returns the session if the caller is an admin, otherwise null. */
export async function getAdminSession() {
  const session = await auth();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN"].includes(session.user.role as string)) {
    return null;
  }
  return session;
}
