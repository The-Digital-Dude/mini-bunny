import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { reorderRows } from "@/lib/reorder"

const label = (v: { size: string; color: string }) => [v.size, v.color].filter((x) => x && x !== "Default" && x !== "One Size").join(" / ")
const named = (v: { size: string; color: string; product: { name: string } }) => [v.product.name, label(v)].filter(Boolean).join(", ")

/** One part of the stock room at a time: what to reorder, purchases, suppliers, who is waiting, history. */
export async function GET(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const view = new URL(req.url).searchParams.get("view")

  if (view === "purchases") {
    const rows = await prisma.purchaseOrder.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { supplier: { select: { name: true } }, items: { include: { variant: { select: { size: true, color: true, product: { select: { name: true } } } } } } },
    })
    return NextResponse.json({
      rows: rows.map((p) => ({
        id: p.id, number: p.poNumber, supplier: p.supplier.name, status: p.status, total: Number(p.totalCost), createdAt: p.createdAt,
        items: p.items.map((i) => `${named(i.variant)} × ${i.quantity}`),
      })),
    })
  }

  if (view === "suppliers") {
    const rows = await prisma.supplier.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { purchaseOrders: true } } } })
    return NextResponse.json({ rows: rows.map((s) => ({ id: s.id, name: s.name, phone: s.phone, note: s.note, orders: s._count.purchaseOrders })) })
  }

  if (view === "waiting") {
    const rows = await prisma.stockAlert.findMany({
      where: { notified: false },
      orderBy: { createdAt: "asc" },
      take: 100,
      include: { variant: { select: { size: true, color: true, stock: true, product: { select: { name: true } } } } },
    })
    return NextResponse.json({ rows: rows.map((a) => ({ id: a.id, email: a.email, item: named(a.variant), stock: a.variant.stock, createdAt: a.createdAt })) })
  }

  if (view === "history") {
    const moves = await prisma.auditLog.findMany({ where: { action: "STOCK_MOVEMENT" }, orderBy: { createdAt: "desc" }, take: 60 })
    const variants = await prisma.productVariant.findMany({
      where: { id: { in: moves.map((m) => m.entityId).filter((x): x is string => !!x) } },
      select: { id: true, size: true, color: true, product: { select: { name: true } } },
    })
    const by = new Map(variants.map((v) => [v.id, v]))
    return NextResponse.json({
      rows: moves.map((m) => {
        let after: any = {}
        try { after = typeof m.after === "string" ? JSON.parse(m.after) : m.after ?? {} } catch {}
        const v = by.get(m.entityId ?? "")
        return { id: m.id, item: v ? named(v) : "Removed item", delta: Number(after.delta) || 0, reason: String(after.reason ?? ""), createdAt: m.createdAt }
      }),
    })
  }

  // what to reorder: the last 30 days of sales, enough for the next 30
  const rows = (await reorderRows(30, 30)).slice(0, 60)
  return NextResponse.json({
    rows: rows.map((r) => ({ id: r.v.id, item: named(r.v), stock: r.v.stock, sold: r.units, suggested: r.suggested, cost: r.cost })),
  })
}
