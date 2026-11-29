import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const schema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(30).optional().default(""),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(200).optional().or(z.literal("")),
});

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Check your details — passwords need at least 8 characters" }, { status: 400 });
  }
  const { name, phone, currentPassword, newPassword } = parsed.data;

  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { password: true } });
  if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });

  let password: string | undefined;
  if (newPassword) {
    // Accounts with a password must confirm it; Google-only accounts can set one.
    if (user.password && !(currentPassword && (await bcrypt.compare(currentPassword, user.password)))) {
      return NextResponse.json({ error: "Your current password is incorrect" }, { status: 400 });
    }
    password = await bcrypt.hash(newPassword, 12);
  }

  await db.user.update({
    where: { id: session.user.id },
    data: { name, phone: phone || null, ...(password && { password }) },
  });
  return NextResponse.json({ ok: true });
}
