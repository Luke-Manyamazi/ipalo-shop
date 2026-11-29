import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ProfileForm } from "@/components/auth/ProfileForm";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login?from=/account/profile");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, phone: true, password: true },
  });
  if (!user) redirect("/auth/login?from=/account/profile");

  return (
    <div className="bg-white min-h-[70vh]">
      <section className="bg-[#f8f5f0] px-4 py-16 sm:py-20">
        <div className="max-w-xl mx-auto">
          <Link
            href="/account"
            className="inline-flex items-center gap-2 text-xs text-neutral-500 hover:text-[#0a0a0a] transition-colors mb-5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to account
          </Link>
          <h1 className="text-3xl sm:text-4xl font-light tracking-tight text-[#0a0a0a]">Profile</h1>
        </div>
      </section>
      <section className="max-w-xl mx-auto px-4 py-12">
        <ProfileForm
          name={user.name ?? ""}
          phone={user.phone ?? ""}
          email={user.email}
          hasPassword={Boolean(user.password)}
        />
      </section>
    </div>
  );
}
