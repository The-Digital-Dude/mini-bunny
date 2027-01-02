import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { settlePrices } from "@/lib/prices"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { withStoreRevalidate } from "@/lib/revalidateStore"

type Body = {
  categoryId?: string
  mode: "PERCENT" | "FLAT"
  amount: number // positive raises prices, negative lowers them
  round?: 0 | 5 | 10
  apply?: boolean
}

function newPrice(old: number, mode: Body["mode"], amount: number, round: number): number {
  let p = mode === "PERCENT" ? old * (1 + amount / 100) : old + amount
  if (round > 0) p = Math.round(p / round) * round
  return Math.max(1, Math.round(p))
}

// Preview (apply=false) or apply a price change to many products at once.
// Products with their own per-variant price overrides keep those overrides.
async function POST_handler(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const body = (await req.json()) as Body
    const amount = Number(body.amount)
    if (!Number.isFinite(amount) || amount === 0) return NextResponse.json({ error: "Enter an amount to change prices by" }, { status: 400 })
    if (body.mode !== "PERCENT" && body.mode !== "FLAT") return NextResponse.json({ error: "Invalid mode" }, { status: 400 })
    if (body.mode === "PERCENT" && (amount <= -90 || amount > 500)) {
      return NextResponse.json({ error: "Percent must be between -90 and 500" }, { status: 400 })
    }
    const round = [5, 10].includes(Number(body.round)) ? Number(body.round) : 0

    const products = await prisma.product.findMany({
      where: { isActive: true, ...(body.categoryId ? { categoryId: body.categoryId } : {}) },
      select: { id: true, name: true, price: true, comparePrice: true, variants: { select: { price: true } } },
    })

    const changes = products
      .map((p) => {
        const old = Number(p.price)
        const next = newPrice(old, body.mode, amount, round)
        const cmp = p.comparePrice ? Number(p.comparePrice) : null
        // keep the "was" price sensible: shift it by the same rule, but never below the new price
        const nextCompare = cmp ? Math.max(next, newPrice(cmp, body.mode, amount, round)) : null
        const overrides = p.variants.filter((v) => v.price !== null).length
        return { id: p.id, name: p.name, old, next, cmp, nextCompare, overrides }
      })
      .filter((c) => c.next !== c.old)

    const preview = {
      count: changes.length,
      totalProducts: products.length,
      withVariantOverrides: changes.filter((c) => c.overrides > 0).length,
      sample: changes.slice(0, 15).map((c) => ({ id: c.id, name: c.name, old: c.old, next: c.next })),
    }
    if (!body.apply) return NextResponse.json({ applied: false, ...preview })

    const CHUNK = 50
    for (let i = 0; i < changes.length; i += CHUNK) {
      await prisma.$transaction(
        changes.slice(i, i + CHUNK).map((c) =>
          prisma.product.update({ where: { id: c.id }, data: { price: c.next, ...(c.nextCompare ? { comparePrice: c.nextCompare } : {}) } })
        )
      )
      for (const c of changes.slice(i, i + CHUNK)) await settlePrices(prisma, c.id, { price: c.old, comparePrice: c.cmp })
    }
    await logAudit({
      action: "BULK_PRICE_CHANGE",
      entityType: "Product",
      before: { categoryId: body.categoryId || "ALL" },
      after: { mode: body.mode, amount, round, productsChanged: changes.length },
    })
    return NextResponse.json({ applied: true, ...preview })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed" }, { status: 500 })
  }
}

export const POST = withStoreRevalidate(POST_handler)
