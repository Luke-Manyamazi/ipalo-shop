import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getAdminSession } from "@/lib/admin";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const count = await db.product.count({ where: { categoryId: id } });
    if (count > 0) {
      return NextResponse.json(
        { error: `Move or delete its ${count} product${count === 1 ? "" : "s"} first` },
        { status: 409 }
      );
    }
    await db.category.updateMany({ where: { parentId: id }, data: { parentId: null } });
    await db.category.delete({ where: { id } });
    revalidatePath("/shop");
    revalidatePath("/");
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete category error:", error);
    return NextResponse.json({ error: "Failed to delete category" }, { status: 500 });
  }
}
