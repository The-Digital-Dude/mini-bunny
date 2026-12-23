import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

export async function PUT(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const { variantId, costPrice } = await req.json().catch(() => ({}))
  const cost = Number(costPrice)
  if (!variantId || !(cost >= 0) || cost > 1_000_000) return NextResponse.json({ error: "Enter a valid cost" }, { status: 400 })
  await prisma.productVariant.update({ where: { id: String(variantId) }, data: { costPrice: cost } })
  return NextResponse.json({ ok: true })
}
