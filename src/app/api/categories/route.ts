import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getAdminSession } from "@/lib/admin";
import { slugify } from "@/lib/utils";

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { name, description } = await req.json();
    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }
    const slug = slugify(String(name));
    if (await db.category.findUnique({ where: { slug } })) {
      return NextResponse.json({ error: "A category with that name already exists" }, { status: 409 });
    }
    const category = await db.category.create({
      data: { name: String(name).trim(), slug, description: description ? String(description) : null },
    });
    revalidatePath("/shop");
    revalidatePath("/");
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error("Create category error:", error);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}
