import { NextResponse } from "next/server"
import { createHash } from "crypto"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { nextOrderNumber } from "@/lib/orderNumber"
import { takeStock } from "@/lib/stock"
import { readOrderSheet, type SheetRow } from "@/lib/orderSheet"

export const maxDuration = 60
const DAY = 86_400_000

async function plan(rows: SheetRow[], date: string) {
  const codes = [...new Set(rows.flatMap((r) => r.codes.map((c) => c.code)))]
  const variants = await prisma.productVariant.findMany({
    where: { OR: codes.map((c) => ({ sku: { equals: c, mode: "insensitive" as const } })) },
    include: { product: true },
  })
  const existing = await prisma.order.findMany({
    where: { shippingPhone: { in: rows.map((r) => r.phone).filter(Boolean) }, status: { not: "CANCELLED" } },
    select: { orderNumber: true, shippingPhone: true, createdAt: true, items: { select: { variantId: true } } },
  })
  const seen = new Map<string, number>()
  return rows.map((row) => {
    const items = row.codes.map((c) => {
      const v = variants.find((x) => x.sku.toLowerCase() === c.code.toLowerCase())
      return { code: c.code, quantity: c.quantity, v }
    })
    const problems: string[] = []
    const missing = items.filter((i) => !i.v).map((i) => i.code)
    if (missing.length) problems.push(`Unknown code: ${missing.join(", ")}`)
    if (row.total === null) problems.push("No total with courier")
    const cancelled = /cancel|double|বাতিল/i.test(row.note)
    const key = `${row.phone}|${row.codes.map((c) => c.code.toLowerCase()).sort().join(",")}`
    let duplicate = ""
    if (!cancelled && row.phone.length >= 11) {
      const at = new Date(`${date}T12:00:00+06:00`).getTime()
      const old = existing.find((o) => o.shippingPhone === row.phone && Math.abs(o.createdAt.getTime() - at) <= 7 * DAY && items.some((i) => o.items.some((x) => x.variantId === i.v?.id)))
      if (old) duplicate = `Already on ${old.orderNumber}`
      else if (seen.has(key)) duplicate = `Same as row ${seen.get(key)}`
      seen.set(key, row.line)
    }
    const status = cancelled ? "CANCELLED" : /hold/i.test(row.note) ? "PENDING" : "CONFIRMED"
    return { row, items, problems, duplicate, status }
  })
}

export async function POST(req: Request) {
  const { error, session } = await requireAdmin()
  if (error) return error
  try {
    const { text, date, lines, reduceStock } = await req.json()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return NextResponse.json({ error: "Choose the order date" }, { status: 400 })
    const rows = readOrderSheet(String(text || ""))
    if (!rows.length) return NextResponse.json({ error: "No order rows found. Copy the columns SL to notes." }, { status: 400 })
    if (rows.length > 300) return NextResponse.json({ error: "Import at most 300 rows at a time" }, { status: 400 })
    const planned = await plan(rows, date)

    if (!Array.isArray(lines)) {
      return NextResponse.json({
        preview: planned.map((p) => ({
          line: p.row.line, sl: p.row.sl, name: p.row.name, phone: p.row.phone, total: p.row.total, note: p.row.note,
          items: p.items.map((i) => `${i.quantity}× ${i.v ? i.v.product.name : i.code}`).join(", "),
          status: p.status, problems: p.problems, duplicate: p.duplicate,
        })),
      })
    }

    let created = 0
    const failed: string[] = []
    const chosen = planned.filter((p) => lines.includes(p.row.line) && !p.problems.length)
    for (const p of chosen) {
      const r = p.row
      // the same row pasted twice on the same date is only saved once
      const clientOrderId = `import-${createHash("sha1").update(JSON.stringify([date, r.sl, r.phone, r.address, r.codes, r.total])).digest("hex").slice(0, 24)}`
      try {
        await prisma.$transaction(async (tx) => {
          if (await tx.order.findFirst({ where: { clientOrderId } })) throw new Error("already imported")
          const number = await nextOrderNumber(tx)
          const list = p.items.map((i) => i.v!.price ?? i.v!.product.price)
          const listed = p.items.reduce((s, i, n) => s + Number(list[n]) * i.quantity, 0)
          const subtotal = r.price ?? Math.min(listed, r.total!)
          const extra = r.total! - subtotal
          await tx.order.create({
            data: {
              orderNumber: number,
              clientOrderId,
              createdAt: new Date(new Date(`${date}T12:00:00+06:00`).getTime() + r.line * 1000),
              channel: "OTHER",
              channelRef: `Sheet import ${date}, row ${r.line}`,
              status: p.status,
              paymentMethod: "COD",
              paymentStatus: "UNPAID",
              subtotal,
              shippingCharge: Math.max(0, extra),
              discount: Math.max(0, -extra),
              total: r.total!,
              note: r.note || null,
              isGuest: true,
              shippingName: r.name || "Customer",
              shippingPhone: r.phone,
              shippingAddress: r.address,
              shippingArea: "",
              shippingDistrict: "",
              shippingDivision: "",
              items: { create: p.items.map((i, n) => ({ productId: i.v!.productId, variantId: i.v!.id, productName: i.v!.product.name, size: i.v!.size, color: i.v!.color, quantity: i.quantity, price: list[n] })) },
              statusLogs: { create: { status: p.status, note: "Imported from order sheet" } },
            },
          })
          if (reduceStock && p.status !== "CANCELLED") {
            for (const i of p.items) {
              if (!(await takeStock(tx, i.v!.id, i.quantity, "SALE", number))) throw new Error(`not enough stock for ${i.code}`)
            }
          }
        }, { timeout: 30000 })
        created++
      } catch (e: any) {
        failed.push(`Row ${r.line}: ${e.message}`)
      }
    }
    await logAudit({ actorId: session!.user.id, actorEmail: session!.user.email, actorRole: session!.user.role, action: "order.imported", entityType: "Order", entityId: "bulk", after: { date, created, failed } })
    revalidatePath("/", "layout")
    return NextResponse.json({ created, failed })
  } catch (e: any) {
    console.error("Order import error", e)
    return NextResponse.json({ error: "Import failed" }, { status: 500 })
  }
}
