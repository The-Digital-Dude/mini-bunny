import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { settlePrices } from "@/lib/prices"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { withStoreRevalidate } from "@/lib/revalidateStore"
import { saleChange } from "@/lib/sale"

const num = (x: unknown) => (x === null ? null : Number(x))

// Preview (apply=false) or apply a sale: lower the price and keep the old one crossed out, or put it back.
async function POST_handler(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const body = await req.json()
    const end = body.action === "END"
    const amount = Number(body.amount)
    const mode = body.mode === "FLAT" ? ("FLAT" as const) : ("PERCENT" as const)
    if (!end && !(amount > 0 && (mode === "FLAT" || amount <= 90))) return NextResponse.json({ error: "Enter a discount (up to 90%)" }, { status: 400 })
    const round = [5, 10].includes(Number(body.round)) ? Number(body.round) : 0
    const ids: string[] | null = Array.isArray(body.productIds) ? body.productIds.map(String) : null
    if (ids && !ids.length) return NextResponse.json({ error: "Choose at least one product" }, { status: 400 })

    const rows = await prisma.product.findMany({
      where: { isActive: true, ...(ids ? { id: { in: ids } } : body.categoryId ? { categoryId: String(body.categoryId) } : {}) },
      select: { id: true, name: true, price: true, comparePrice: true, variants: { select: { id: true, price: true, comparePrice: true } } },
      orderBy: { name: "asc" },
    })
    const changes = rows.flatMap((r) => {
      const p = { price: Number(r.price), comparePrice: num(r.comparePrice), variants: r.variants.map((v) => ({ id: v.id, price: num(v.price), comparePrice: num(v.comparePrice) })) }
      const change = saleChange(p, end ? null : { mode, amount, round })
      return change ? [{ id: r.id, name: r.name, old: p.price, change }] : []
    })
    const preview = { count: changes.length, sample: changes.slice(0, 15).map((c) => ({ id: c.id, name: c.name, old: c.old, next: c.change.price })) }
    if (!body.apply) return NextResponse.json({ applied: false, ...preview })

    for (let i = 0; i < changes.length; i += 25) {
      await prisma.$transaction(
        changes.slice(i, i + 25).flatMap(({ id, change }) => [
          prisma.product.update({ where: { id }, data: { price: change.price, comparePrice: change.comparePrice } }),
          ...change.variants.map((v) => prisma.productVariant.update({ where: { id: v.id }, data: { price: v.price, comparePrice: v.comparePrice } })),
        ])
      )
    }
    for (const c of changes) await settlePrices(prisma, c.id)
    await logAudit({ action: end ? "SALE_ENDED" : "SALE_STARTED", entityType: "Product", after: { mode, amount: end ? null : amount, productsChanged: changes.length, products: changes.map((c) => ({ id: c.id, was: c.old, now: c.change.price })) } })
    return NextResponse.json({ applied: true, ...preview })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed" }, { status: 500 })
  }
}

export const POST = withStoreRevalidate(POST_handler)
