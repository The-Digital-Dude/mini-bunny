import { NextResponse } from "next/server"
import { takeStock } from "@/lib/stock"
import { Prisma } from "@prisma/client"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { revalidatePath } from "next/cache"
import { CHANNELS } from "@/lib/channels"


class SaleError extends Error {}

// One place to enter any order, whatever channel it came from (counter, Facebook,
// Instagram, WhatsApp, phone). Stock is decremented atomically, the order number
// can't collide, and `clientOrderId` makes a double-click harmless.
export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const body = await req.json()
    const { items, address, paymentMethod, shippingCharge, note, channelRef, clientOrderId } = body
    const channel: string = CHANNELS.includes(body.channel) ? body.channel : "OTHER"
    const isCounter = channel === "POS"

    if (!Array.isArray(items) || !items.length) {
      return NextResponse.json({ error: "Add at least one product" }, { status: 400 })
    }
    if (!address?.phone || (!isCounter && !address?.name)) {
      return NextResponse.json({ error: "Customer name and phone are required" }, { status: 400 })
    }

    // Idempotency: same key => return the order we already made.
    if (clientOrderId) {
      const dup = await prisma.order.findUnique({ where: { clientOrderId }, select: { id: true } })
      if (dup) return NextResponse.json({ orderId: dup.id, duplicate: true })
    }

    const variants = await prisma.productVariant.findMany({
      where: { id: { in: items.map((i: any) => i.variantId) } },
      include: { product: { select: { price: true } } },
    })
    const variantMap = Object.fromEntries(variants.map((v) => [v.id, v]))

    for (const item of items) {
      const v = variantMap[item.variantId]
      if (!v) return NextResponse.json({ error: `Variant not found for "${item.name}"` }, { status: 400 })
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        return NextResponse.json({ error: `Invalid quantity for "${item.name}"` }, { status: 400 })
      }
      if (v.stock < item.quantity) {
        return NextResponse.json(
          { error: `Only ${v.stock} unit(s) of "${item.name}" (${item.size}) left in stock` },
          { status: 400 },
        )
      }
    }

    const priceOf = (id: string) => Number(variantMap[id].price ?? variantMap[id].product.price)
    const subtotal = items.reduce((s: number, i: any) => s + priceOf(i.variantId) * i.quantity, 0)
    const shipping = isCounter ? 0 : Math.max(0, Number(shippingCharge) || 0)
    const discount = Math.min(subtotal, Math.max(0, Number(body.discount) || 0))
    const total = subtotal - discount + shipping
    // Split payment: several lines (cash + bKash …). Falls back to the single-method fields.
    const ALLOWED_METHODS = ["CASH", "COD", "BKASH", "NAGAD", "ROCKET", "STORE_CREDIT"]
    const payLines: { method: string; amount: number; trxId?: string }[] = Array.isArray(body.payments)
      ? body.payments
          .map((p: any) => ({ method: String(p?.method || ""), amount: Math.floor(Number(p?.amount) || 0), trxId: p?.trxId ? String(p.trxId).slice(0, 60) : undefined }))
          .filter((p: any) => ALLOWED_METHODS.includes(p.method) && p.amount > 0)
      : []
    const splitSum = payLines.reduce((s, p) => s + p.amount, 0)
    if (payLines.length && splitSum > total) {
      return NextResponse.json({ error: `Payments (৳${splitSum.toLocaleString()}) are more than the total (৳${total.toLocaleString()})` }, { status: 400 })
    }
    const paid = payLines.length
      ? splitSum
      : Math.min(total, Math.max(0, body.markPaid ? total : Number(body.amountPaid) || 0))
    const distinctMethods = [...new Set(payLines.map((p) => p.method))]
    const resolvedMethod = distinctMethods.length > 1 ? "SPLIT" : distinctMethods[0] || paymentMethod || (isCounter ? "CASH" : "COD")
    const paymentStatus = paid >= total ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID"

    const year = new Date().getFullYear()
    let created: { id: string } | null = null
    for (let attempt = 0; attempt < 5 && !created; attempt++) {
      try {
        created = await prisma.$transaction(async (tx) => {
          for (const item of items) {
            // guarded decrement: fails if someone else bought the last unit meanwhile
            const ok = await takeStock(tx, item.variantId, item.quantity, "SALE", clientOrderId || undefined)
            if (!ok) throw new SaleError(`Insufficient stock for ${item.name} (${item.size})`)
          }
          const count = await tx.order.count()
          const orderNumber = `ORD-${year}-${String(count + 1 + attempt).padStart(4, "0")}`
          const order = await tx.order.create({
            data: {
              orderNumber,
              status: isCounter ? "DELIVERED" : "CONFIRMED",
              paymentStatus,
              paymentMethod: resolvedMethod,
              subtotal,
              discount,
              shippingCharge: shipping,
              total,
              amountPaid: paid,
              channel,
              channelRef: channelRef || null,
              clientOrderId: clientOrderId || null,
              isGuest: true,
              note: note || (isCounter ? "Counter sale" : `Manual order via ${channel}`),
              shippingName: address.name || "Walk-in customer",
              shippingPhone: address.phone,
              shippingAddress: address.fullAddress || (isCounter ? "In-store" : ""),
              shippingArea: address.area || "",
              shippingDistrict: address.district || "",
              shippingDivision: address.division || "",
              items: {
                create: items.map((i: any) => ({
                  productId: i.productId,
                  productName: i.name,
                  variantId: i.variantId,
                  quantity: i.quantity,
                  price: priceOf(i.variantId),
                  size: i.size || "Default",
                  color: i.color || "Default",
                })),
              },
            },
            select: { id: true },
          })
          await tx.orderStatusLog.create({
            data: { orderId: order.id, status: isCounter ? "DELIVERED" : "CONFIRMED", note: `Created by admin (${channel})` },
          })
          // one log line per payment so the receipt can list every method used
          for (const line of payLines) {
            await tx.orderStatusLog.create({
              data: { orderId: order.id, status: isCounter ? "DELIVERED" : "CONFIRMED", note: `Payment received ৳${line.amount.toLocaleString()} via ${line.method}${line.trxId ? ` (trx ${line.trxId})` : ""}` },
            })
          }
          return order
        })
      } catch (e: any) {
        // order-number collision → retry with a new number; anything else bubbles up
        const target = String((e as Prisma.PrismaClientKnownRequestError)?.meta?.target ?? "")
        if (e?.code === "P2002" && target.includes("orderNumber")) continue
        if (e?.code === "P2002" && target.includes("clientOrderId")) {
          const dup = await prisma.order.findUnique({ where: { clientOrderId }, select: { id: true } })
          if (dup) return NextResponse.json({ orderId: dup.id, duplicate: true })
        }
        throw e
      }
    }
    if (!created) return NextResponse.json({ error: "Could not allocate an order number, try again" }, { status: 503 })

    revalidatePath("/", "layout")
    return NextResponse.json({ orderId: created.id })
  } catch (e: any) {
    console.error("Manual order error", e)
    if (e instanceof SaleError) return NextResponse.json({ error: e.message }, { status: 400 })
    return NextResponse.json({ error: e.message || "Failed to create order" }, { status: 500 })
  }
}
