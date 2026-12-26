import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { listProducts } from "@/lib/appProducts"
import { logStockAdjustment } from "@/lib/stock"
import { notifyStockAlerts } from "@/lib/stockAlert"
import { notifyPriceDrop } from "@/lib/priceDrop"
import { withStoreRevalidate } from "@/lib/revalidateStore"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: Request, { params }: Params) {
  const { error } = await requireAdmin()
  if (error) return error
  const { id } = await params
  const [product] = await listProducts(prisma, { id })
  return product ? NextResponse.json(product) : NextResponse.json({ error: "Not found" }, { status: 404 })
}

class Changed extends Error {}

/**
 * Changes only what is sent. Each stock change carries the figure the app was
 * showing, so a sale made in the meantime is not overwritten.
 */
async function PATCH_handler(req: Request, { params }: Params) {
  const { error } = await requireAdmin()
  if (error) return error
  const { id } = await params
  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: "Nothing to change" }, { status: 400 })

  const before = await prisma.product.findUnique({ where: { id }, select: { price: true, images: { select: { sortOrder: true } } } })
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const data: { name?: string; price?: number; isActive?: boolean } = {}
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim()
  if (body.price !== undefined) {
    const price = Number(body.price)
    if (!Number.isFinite(price) || price <= 0) return NextResponse.json({ error: "Enter a price above 0" }, { status: 400 })
    data.price = price
  }
  if (typeof body.isActive === "boolean") data.isActive = body.isActive

  const stock: { id: string; stock: number; was: number }[] = Array.isArray(body.variants) ? body.variants : []
  if (stock.some((v) => !Number.isInteger(v.stock) || v.stock < 0 || !Number.isInteger(v.was))) {
    return NextResponse.json({ error: "Stock must be a whole number" }, { status: 400 })
  }
  const images: string[] = Array.isArray(body.addImages) ? body.addImages.filter((u: unknown) => typeof u === "string" && u.startsWith("https://")) : []
  const nextOrder = Math.max(-1, ...before.images.map((i) => i.sortOrder)) + 1

  try {
    await prisma.$transaction(async (tx) => {
      for (const v of stock) {
        const done = await tx.productVariant.updateMany({ where: { id: v.id, productId: id, stock: v.was }, data: { stock: v.stock } })
        if (done.count !== 1) throw new Changed()
        await logStockAdjustment(tx, v.id, v.was, v.stock, "app")
      }
      if (Object.keys(data).length) await tx.product.update({ where: { id }, data })
      if (images.length) await tx.productImage.createMany({ data: images.map((url, i) => ({ productId: id, url, alt: "", sortOrder: nextOrder + i })) })
    })
  } catch (e) {
    if (e instanceof Changed) return NextResponse.json({ error: "Stock changed while you were editing. Open the product again." }, { status: 409 })
    throw e
  }

  for (const v of stock) if (v.was === 0 && v.stock > 0) notifyStockAlerts(v.id).catch(() => {})
  if (data.price) notifyPriceDrop(id, Number(before.price), data.price).catch(() => {})
  return NextResponse.json({ ok: true })
}

export const PATCH = withStoreRevalidate(PATCH_handler)
