import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { addStock, takeStock } from "@/lib/stock"
import { nextOrderNumber } from "@/lib/orderNumber"
import { cancelOrder, heldQty, OrderError } from "@/lib/orderAdmin"

type Ctx = { params: Promise<{ id: string }> }

async function windowDays() {
  const row = await prisma.setting.findUnique({ where: { key: "exchange_window_days" } }).catch(() => null)
  return Number(row?.value) > 0 ? Number(row!.value) : 7
}

const failed = (e: any) => {
  if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 })
  console.error("Exchange error", e)
  return NextResponse.json({ error: "Could not save the exchange" }, { status: 500 })
}

/** Exchanges made from this order, or the order this one replaces items of. */
export async function GET(_req: Request, { params }: Ctx) {
  const { error } = await requireAdmin()
  if (error) return error
  const { id } = await params
  const order = await prisma.order.findUnique({ where: { id }, select: { parentOrderId: true } })
  const [exchanges, parent] = await Promise.all([
    prisma.order.findMany({ where: { parentOrderId: id }, include: { items: true }, orderBy: { createdAt: "desc" } }),
    order?.parentOrderId ? prisma.order.findUnique({ where: { id: order.parentOrderId }, include: { items: true } }) : null,
  ])
  return NextResponse.json({ exchanges, parent, windowDays: await windowDays() })
}

/** Create the replacement parcel for a delivered order and hold its stock. */
export async function POST(req: Request, { params }: Ctx) {
  const { error, session } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const body = await req.json()
    const qty = (n: unknown) => Math.max(1, Math.floor(Number(n) || 1))
    const returns: { orderItemId: string; newVariantId: string; quantity?: number }[] = Array.isArray(body.returns) ? body.returns : []
    const extras: { variantId: string; quantity?: number }[] = Array.isArray(body.extras) ? body.extras : []
    const deliveryCharge = Math.max(0, Math.round(Number(body.deliveryCharge) || 0))
    const adminNote = String(body.note || "").trim().slice(0, 120)
    if (!returns.length || returns.some((r) => !r.newVariantId)) throw new OrderError("Choose what is coming back and its replacement")
    if (new Set(returns.map((r) => r.orderItemId)).size !== returns.length) throw new OrderError("An item was listed twice")

    const exchange = await prisma.$transaction(async (tx) => {
      // the order-number lock also stops two exchanges of the same item being made at once
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(720001)`
      const parent = await tx.order.findUnique({
        where: { id },
        include: { items: true, statusLogs: { where: { status: "DELIVERED" }, orderBy: { createdAt: "desc" }, take: 1 } },
      })
      if (!parent) throw new OrderError("Order not found")
      if (parent.orderType === "EXCHANGE") throw new OrderError("Start the exchange from the original order")
      if (parent.status !== "DELIVERED" && !(parent.status === "PARTIALLY_DELIVERED" && parent.partialItemsConfirmed)) {
        throw new OrderError("Only delivered orders can be exchanged")
      }
      const window = await windowDays()
      const days = (Date.now() - (parent.statusLogs[0]?.createdAt ?? parent.updatedAt).getTime()) / 86_400_000
      if (!body.ignoreWindow && days > window) {
        throw new OrderError(`Delivered ${Math.floor(days)} days ago; the exchange window is ${window} days. Tick "allow anyway" to continue.`)
      }

      // units already being exchanged cannot come back twice
      const open = await tx.orderItem.findMany({
        where: { order: { parentOrderId: id, status: { not: "CANCELLED" } }, exchangeReplacesItemId: { not: null } },
      })
      let credit = 0
      for (const r of returns) {
        const item = parent.items.find((i) => i.id === r.orderItemId)
        if (!item) throw new OrderError("Item not found on this order")
        const used = open.filter((o) => o.exchangeReplacesItemId === item.id).reduce((s, o) => s + o.quantity, 0)
        if (qty(r.quantity) > heldQty(item) - used) throw new OrderError(`${item.productName}: not that many left to exchange`)
        if (r.newVariantId === item.variantId) throw new OrderError("The replacement must be a different size, colour or product")
        credit += Number(item.price) * qty(r.quantity)
      }

      const wanted = [
        ...returns.map((r) => ({ variantId: r.newVariantId, quantity: qty(r.quantity), replaces: r.orderItemId as string | null })),
        ...extras.map((x) => ({ variantId: x.variantId, quantity: qty(x.quantity), replaces: null as string | null })),
      ]
      const variants = await tx.productVariant.findMany({ where: { id: { in: wanted.map((w) => w.variantId) } }, include: { product: true } })
      const lines = wanted.map((w) => {
        const v = variants.find((x) => x.id === w.variantId)
        if (!v) throw new OrderError("A selected product no longer exists")
        return { ...w, v, price: Number(v.price ?? v.product.price) }
      })
      const number = await nextOrderNumber(tx)
      for (const l of lines) {
        if (!(await takeStock(tx, l.variantId, l.quantity, "SALE", number))) throw new OrderError(`${l.v.product.name} is out of stock`)
      }

      const difference = lines.reduce((s, l) => s + l.price * l.quantity, 0) - credit
      const owes = Math.max(0, difference)
      const refund = Math.max(0, -difference)
      const total = owes + deliveryCharge
      const backText = returns.map((r) => `${qty(r.quantity)}x ${parent.items.find((i) => i.id === r.orderItemId)!.productName}`).join("; ")

      const created = await tx.order.create({
        data: {
          orderNumber: number,
          orderType: "EXCHANGE",
          parentOrderId: parent.id,
          exchangeReturnStatus: "PENDING_PICKUP",
          exchangeRefundAmount: refund || null,
          userId: parent.userId,
          addressId: parent.addressId,
          isGuest: parent.isGuest,
          guestEmail: parent.guestEmail,
          channel: parent.channel,
          status: "CONFIRMED",
          paymentMethod: "COD",
          paymentStatus: total > 0 ? "UNPAID" : "PAID",
          subtotal: owes,
          shippingCharge: deliveryCharge,
          total,
          note: `EXCHANGE of ${parent.orderNumber}. Collect back: ${backText}. ${adminNote}`.trim().slice(0, 450),
          shippingName: parent.shippingName,
          shippingPhone: parent.shippingPhone,
          shippingAddress: parent.shippingAddress,
          shippingArea: parent.shippingArea,
          shippingDistrict: parent.shippingDistrict,
          shippingDivision: parent.shippingDivision,
          items: {
            create: lines.map((l) => ({
              productId: l.v.productId, variantId: l.variantId, productName: l.v.product.name, size: l.v.size, color: l.v.color,
              quantity: l.quantity, price: l.price,
              exchangeReplacesItemId: l.replaces, exchangeReturnStatus: l.replaces ? "PENDING_PICKUP" : null,
            })),
          },
          statusLogs: { create: { status: "CONFIRMED", note: `Exchange for ${parent.orderNumber}` } },
        },
      })
      await tx.orderStatusLog.create({ data: { orderId: parent.id, status: parent.status, note: `Exchange started (${number})` } })
      return created
    }, { timeout: 30000 })

    await logAudit({ actorId: session!.user.id, actorEmail: session!.user.email, actorRole: session!.user.role, action: "order.exchange_created", entityType: "Order", entityId: id, after: body })
    revalidatePath("/", "layout")
    return NextResponse.json({ id: exchange.id, orderNumber: exchange.orderNumber })
  } catch (e) {
    return failed(e)
  }
}

/** On the exchange order: mark an old item received, mark the refund paid, or cancel. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const { action, itemId, resellable, method } = await req.json()
    const exchange = await prisma.order.findUnique({ where: { id }, include: { items: true } })
    if (!exchange || exchange.orderType !== "EXCHANGE") throw new OrderError("Exchange order not found")

    if (action === "cancel") {
      if (["SHIPPED", "DELIVERED", "PARTIALLY_DELIVERED"].includes(exchange.status)) throw new OrderError("It is already with the courier")
      await cancelOrder(id, "exchange cancelled")
    } else if (exchange.status === "CANCELLED") {
      throw new OrderError("This exchange is cancelled")
    } else if (action === "refund_paid") {
      if (!(Number(exchange.exchangeRefundAmount) > 0) || exchange.exchangeRefundPaidAt) throw new OrderError("No refund is waiting")
      const via = ["BKASH", "NAGAD", "BANK", "CASH"].includes(method) ? method : "OTHER"
      await prisma.order.update({ where: { id }, data: { exchangeRefundPaidAt: new Date(), exchangeRefundMethod: via } })
      await prisma.orderStatusLog.create({ data: { orderId: id, status: exchange.status, note: `Refund of ৳${Number(exchange.exchangeRefundAmount)} paid via ${via}` } })
    } else if (action === "received") {
      const line = exchange.items.find((i) => i.id === itemId && i.exchangeReplacesItemId)
      if (!line) throw new OrderError("Returned item not found")
      await prisma.$transaction(async (tx) => {
        // only one click can claim the pending line, so stock is never added twice
        const claimed = await tx.orderItem.updateMany({
          where: { id: line.id, exchangeReturnStatus: "PENDING_PICKUP" },
          data: { exchangeReturnStatus: resellable ? "RECEIVED_RESTOCKED" : "RECEIVED_DAMAGED" },
        })
        if (!claimed.count) throw new OrderError("This item was already received")
        const source = await tx.orderItem.findUnique({ where: { id: line.exchangeReplacesItemId! } })
        if (resellable && source) await addStock(tx, source.variantId, line.quantity, "RETURN", exchange.orderNumber)
        const left = await tx.orderItem.count({ where: { orderId: id, exchangeReturnStatus: "PENDING_PICKUP" } })
        await tx.order.update({ where: { id }, data: { exchangeReturnStatus: left ? "PENDING_PICKUP" : "RECEIVED" } })
        await tx.orderStatusLog.create({
          data: { orderId: id, status: exchange.status, note: `Old ${source?.productName ?? "item"} received, ${resellable ? "back in stock" : "damaged, not restocked"}` },
        })
      }, { timeout: 30000 })
    } else throw new OrderError("Unknown action")

    revalidatePath("/", "layout")
    return NextResponse.json({ ok: true })
  } catch (e) {
    return failed(e)
  }
}
