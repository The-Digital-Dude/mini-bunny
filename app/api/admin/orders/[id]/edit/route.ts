import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { addStock, takeStock } from "@/lib/stock"
import { OrderError, RELEASED, tellCustomer } from "@/lib/orderAdmin"

type Ctx = { params: Promise<{ id: string }> }

/** Product search for adding a line to an order. */
export async function GET(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const q = new URL(req.url).searchParams.get("q")?.trim() || ""
  if (q.length < 2) return NextResponse.json([])
  const found = await prisma.productVariant.findMany({
    where: { OR: [{ sku: { contains: q, mode: "insensitive" } }, { product: { name: { contains: q, mode: "insensitive" } } }] },
    include: { product: { select: { name: true, price: true } } },
    take: 15,
  })
  return NextResponse.json(found.map((v) => ({
    variantId: v.id, name: v.product.name, sku: v.sku, size: v.size, color: v.color, stock: v.stock,
    price: Number(v.price ?? v.product.price),
  })))
}

export async function PUT(req: Request, { params }: Ctx) {
  const { error, session } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const body = await req.json()
    const name = String(body.name || "").trim()
    const phone = String(body.phone || "").trim()
    const money = (v: unknown) => Math.max(0, Math.round(Number(v) || 0))
    const lines: { id?: string; variantId: string; quantity: number }[] = Array.isArray(body.items) ? body.items : []
    if (!name) throw new OrderError("Customer name is required")
    if (!lines.length) throw new OrderError("An order needs at least one product. Cancel or delete it instead.")
    if (lines.some((l) => !Number.isInteger(l.quantity) || l.quantity < 1)) throw new OrderError("Each quantity must be 1 or more")

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true, user: true } })
      if (!order) throw new OrderError("Order not found")
      if (order.orderType === "EXCHANGE" || order.partialItemsConfirmed) {
        throw new OrderError("Exchange and partly delivered orders cannot be edited. Cancel it and create it again.")
      }

      const kept = new Set(lines.map((l) => l.id).filter(Boolean))
      const added = lines.filter((l) => !l.id)
      const variants = await tx.productVariant.findMany({
        where: { id: { in: added.map((l) => l.variantId) } },
        include: { product: true },
      })

      // Move only the difference in stock
      if (!RELEASED.includes(order.status)) {
        const diff = new Map<string, number>()
        for (const i of order.items) diff.set(i.variantId, (diff.get(i.variantId) || 0) - i.quantity)
        for (const l of lines) {
          const variantId = order.items.find((i) => i.id === l.id)?.variantId || l.variantId
          diff.set(variantId, (diff.get(variantId) || 0) + l.quantity)
        }
        for (const [variantId, change] of diff) {
          if (change < 0) await addStock(tx, variantId, -change, "SALE_CANCELLED", id)
          else if (change > 0 && !(await takeStock(tx, variantId, change, "SALE", id))) {
            throw new OrderError("Not enough stock for the extra quantity")
          }
        }
      }

      let subtotal = 0
      for (const item of order.items) {
        if (!kept.has(item.id)) {
          await tx.orderItem.delete({ where: { id: item.id } })
          continue
        }
        const quantity = lines.find((l) => l.id === item.id)!.quantity
        if (quantity !== item.quantity) await tx.orderItem.update({ where: { id: item.id }, data: { quantity } })
        subtotal += Number(item.price) * quantity
      }
      for (const l of added) {
        const v = variants.find((x) => x.id === l.variantId)
        if (!v) throw new OrderError("A product you added no longer exists")
        const price = Number(v.price ?? v.product.price)
        subtotal += price * l.quantity
        await tx.orderItem.create({
          data: { orderId: id, productId: v.productId, variantId: v.id, productName: v.product.name, size: v.size, color: v.color, quantity: l.quantity, price },
        })
      }

      const shippingCharge = money(body.shippingCharge)
      const discount = Math.min(subtotal, money(body.discount))
      // gift wrap, gift card and deposit amounts stay as they were on the order
      const total = Math.max(0, subtotal - discount + shippingCharge + Number(order.giftWrapCharge) - Number(order.giftCardDiscount))
      const paid = Number(order.amountPaid)
      const saved = await tx.order.update({
        where: { id },
        data: {
          shippingName: name,
          shippingPhone: phone,
          shippingAddress: String(body.address || "").trim(),
          note: String(body.note || "").trim() || null,
          subtotal, discount, shippingCharge, total,
          ...(paid > 0 ? { paymentStatus: paid >= total ? "PAID" : "PARTIAL" } : {}),
        },
      })
      await tx.orderStatusLog.create({
        data: { orderId: id, status: order.status, note: `Order edited by admin. Total ৳${Number(order.total)} → ৳${total}` },
      })
      return { ...saved, user: order.user }
    }, { timeout: 30000 })

    await logAudit({ actorId: session!.user.id, actorEmail: session!.user.email, actorRole: session!.user.role, action: "order.edit", entityType: "Order", entityId: id, after: body })
    revalidatePath("/", "layout")
    const waLink = body.notify
      ? tellCustomer(updated, updated.status, `your order ${updated.orderNumber} was updated. New total: ৳${Number(updated.total)}.`)
      : null
    return NextResponse.json({ ok: true, waLink })
  } catch (e: any) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 })
    console.error("Order edit error", e)
    return NextResponse.json({ error: "Could not save the order. Items that are on a return cannot be removed." }, { status: 500 })
  }
}
