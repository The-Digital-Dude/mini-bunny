import { withStoreRevalidate } from "@/lib/revalidateStore"
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

// Saves the order of one set of sibling categories: the position in `ids` becomes the sort order.
async function POST_handler(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { ids } = await req.json()
    if (!Array.isArray(ids) || ids.length > 500 || ids.some((id) => typeof id !== "string")) {
      return NextResponse.json({ error: "Invalid order" }, { status: 400 })
    }
    await prisma.$transaction(ids.map((id: string, i: number) => prisma.category.update({ where: { id }, data: { sortOrder: i } })))
    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export const POST = withStoreRevalidate(POST_handler)
