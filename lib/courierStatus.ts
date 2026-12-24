import { sendStatusSms } from "@/lib/statusSms"
import prisma from "@/lib/prisma"
import { sendOrderDelivered, sendOrderStatusUpdate, sendShippingDispatched } from "@/lib/email"

// Carrybee status → our order status. Anything not listed only updates the delivery record.
const ORDER_STATUS: Record<string, "SHIPPED" | "DELIVERED" | "RETURNED" | "PARTIALLY_DELIVERED"> = {
  picked: "SHIPPED",
  "at-the-sorting-hub": "SHIPPED",
  "on-the-way-to-central-warehouse": "SHIPPED",
  "at-central-warehouse": "SHIPPED",
  "in-transit": "SHIPPED",
  "received-at-last-mile-hub": "SHIPPED",
  "assigned-for-delivery": "SHIPPED",
  delivered: "DELIVERED",
  "partial-delivery": "PARTIALLY_DELIVERED",
  "returned-to-merchant": "RETURNED",
}

/** "order.in-transit", "In Transit" and "in_transit" all mean the same thing. */
export const carrybeeStatusKey = (s: string) => s.toLowerCase().replace(/^order\./, "").replace(/[\s_]+/g, "-")

export async function applyCarrybeeStatus(orderId: string, raw: string, { quiet = false } = {}) {
  const key = carrybeeStatusKey(raw)
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { user: true, delivery: true } })
  if (!order) return null

  const deliveryStatus = key.toUpperCase().replace(/-/g, "_")
  await prisma.delivery.updateMany({ where: { orderId }, data: { status: deliveryStatus } })

  const next = ORDER_STATUS[key]
  // a late or repeated event never reopens a finished order
  const finished = ["CANCELLED", "RETURNED"].includes(order.status) || (order.status === "PARTIALLY_DELIVERED" && next !== "RETURNED") || (order.status === "DELIVERED" && next !== "RETURNED")
  if (!next || finished || next === order.status) return { deliveryStatus, orderStatus: order.status }

  if (next === "PARTIALLY_DELIVERED") {
    await markPartial(orderId, "Carrybee")
    return { deliveryStatus, orderStatus: next }
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: next, ...(next === "DELIVERED" ? { paymentStatus: "PAID" } : {}) },
  })
  await prisma.orderStatusLog.create({ data: { orderId, status: next, note: `Carrybee: ${key}` } })

  if (quiet) return { deliveryStatus, orderStatus: next }

  await sendStatusSms(orderId, next)

  const to = order.guestEmail || order.user?.email
  if (to) {
    const base = { to, customerName: order.shippingName || order.user?.name || "there", orderNumber: order.orderNumber }
    const send =
      next === "DELIVERED" ? sendOrderDelivered(base)
      : next === "SHIPPED" ? sendShippingDispatched({ ...base, courierName: "Carrybee", trackingNumber: order.delivery?.consignmentId || order.orderNumber })
      : sendOrderStatusUpdate({ ...base, status: next })
    await send.catch((e) => console.error("[carrybee] email failed", e))
  }
  return { deliveryStatus, orderStatus: next }
}

/** The courier left only part of the parcel; the admin then records which items were kept. */
export async function markPartial(orderId: string, courier: string) {
  const changed = await prisma.order.updateMany({
    where: { id: orderId, partialItemsConfirmed: false, status: { notIn: ["PARTIALLY_DELIVERED", "CANCELLED", "RETURNED"] } },
    data: { status: "PARTIALLY_DELIVERED", paymentStatus: "PARTIAL" },
  })
  if (changed.count) {
    await prisma.orderStatusLog.create({
      data: { orderId, status: "PARTIALLY_DELIVERED", note: `${courier}: partial delivery. Record which items were kept.` },
    })
  }
}
