import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { supabase } from "@/lib/supabase-admin";

// Note: PrismaAdapter removed — NextAuth uses JWT strategy so no DB adapter
// is needed for session management. Sign-in uses Supabase REST API for user
// lookup (Prisma can't reach Supabase DB from Vercel's IPv6 environment).

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

async function findOrCreateOAuthUser(email: string, name?: string | null, image?: string | null) {
  const normalised = email.toLowerCase();
  const { data: existing } = await supabase
    .from("users")
    .select("id, role")
    .eq("email", normalised)
    .maybeSingle();
  if (existing) return existing as { id: string; role: string };

  const now = new Date().toISOString();
  const { data: created, error } = await supabase
    .from("users")
    .insert({
      id: crypto.randomUUID(),
      email: normalised,
      name: name ?? null,
      image: image ?? null,
      emailVerified: now,
      role: "CUSTOMER",
      createdAt: now,
      updatedAt: now,
    })
    .select("id, role")
    .single();
  if (error) {
    console.error("OAuth user create failed:", error.message);
    return null;
  }
  return created as { id: string; role: string };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Credentials({
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        // Use Supabase REST API instead of Prisma (works via HTTPS from Vercel)
        const { data: user, error } = await supabase
          .from("users")
          .select("id, email, name, image, password, role")
          .eq("email", parsed.data.email)
          .single();

        if (error || !user || !user.password) return null;

        const passwordMatch = await bcrypt.compare(
          parsed.data.password,
          user.password
        );

        if (!passwordMatch) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      if (user && account?.provider === "google" && user.email) {
        // No DB adapter: map the Google login onto our own users table so
        // orders, roles and account pages work for Google customers too.
        const dbUser = await findOrCreateOAuthUser(user.email, user.name, user.image);
        if (!dbUser) throw new Error("Could not link Google account");
        token.id = dbUser.id;
        token.role = dbUser.role;
      } else if (user) {
        token.role = (user as { role?: string }).role;
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
});
