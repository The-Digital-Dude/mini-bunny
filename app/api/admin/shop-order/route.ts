import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { withStoreRevalidate } from "@/lib/revalidateStore"

async function POST_handler(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const { ids } = await req.json().catch(() => ({}))
  if (!Array.isArray(ids) || ids.length > 200 || ids.some((id) => typeof id !== "string")) {
    return NextResponse.json({ error: "Choose up to 200 products" }, { status: 400 })
  }
  const value = JSON.stringify(ids)
  await prisma.setting.upsert({ where: { key: "shop_order" }, update: { value }, create: { key: "shop_order", value } })
  return NextResponse.json({ success: true })
}

export const POST = withStoreRevalidate(POST_handler)
