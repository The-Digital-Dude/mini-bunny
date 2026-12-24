// Parcels booked on the courier's own site: check they exist, attach them to the order and copy
// their status. Customers are not messaged, because these are often old news.
import prisma from "@/lib/prisma"
import { carrybeeRequest } from "@/lib/carrybee"
import { carrybeeStatusKey, markPartial } from "@/lib/courierStatus"
import { getConsignmentStatus } from "@/lib/steadfast"

export type LinkResult = { order: string; ok: boolean; message: string }

export async function linkParcel(orderRef: string, courier: "STEADFAST" | "CARRYBEE", code = ""): Promise<LinkResult> {
  const ref = orderRef.trim()
  const order = await prisma.order.findFirst({ where: { OR: [{ id: ref }, { orderNumber: { equals: ref, mode: "insensitive" } }] }, include: { delivery: true } })
  const fail = (message: string) => ({ order: order?.orderNumber ?? ref, ok: false, message })
  if (!order) return fail("No order with this number")
  if (order.status === "CANCELLED") return fail("This order is cancelled")

  const id = code.trim().replace(/^#/, "")
  if (courier === "CARRYBEE" && !id) return fail("Carrybee needs the consignment ID")
  if (id && !/^[A-Za-z0-9-]{3,40}$/.test(id)) return fail("That does not look like a parcel ID")
  if (order.delivery?.consignmentId && id && !order.delivery.consignmentId.endsWith(id)) return fail(`Already linked to parcel ${order.delivery.consignmentId}`)

  // Steadfast can be asked by consignment number, tracking code or our order number
  const consignmentId = courier === "CARRYBEE" ? id : !id ? `INV:${order.orderNumber}` : /^\d+$/.test(id) ? id : `TRK:${id}`
  if (id) {
    const other = await prisma.delivery.findFirst({ where: { consignmentId, courier, NOT: { orderId: order.id } }, include: { order: { select: { orderNumber: true } } } })
    if (other) return fail(`That parcel is already on ${other.order.orderNumber}`)
  }

  let raw = ""
  try {
    raw = courier === "CARRYBEE"
      ? String((await carrybeeRequest(`/api/v2/orders/${encodeURIComponent(id)}/details`))?.transfer_status || "")
      : String((await getConsignmentStatus(consignmentId)).status || "")
  } catch (e: any) {
    // Steadfast answers 401 for a parcel it cannot find, even with working keys
    if (courier === "STEADFAST" && /\b401\b/.test(e.message)) return fail("Steadfast has no parcel in your account under that ID or order number")
    return fail(e.message || "The courier did not answer")
  }
  const key = carrybeeStatusKey(raw) // lower case with dashes, for either courier
  if (!key || key === "unknown") return fail(id ? "The courier has no parcel with that ID" : "Not found under this order number")

  const delivery = { courier, consignmentId, trackingCode: id || order.orderNumber, status: key.toUpperCase().replace(/-/g, "_") }
  await prisma.delivery.upsert({ where: { orderId: order.id }, create: { orderId: order.id, ...delivery }, update: delivery })

  const open = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED"].includes(order.status)
  let next: "PROCESSING" | "DELIVERED" | "RETURNED" | null = null
  if (open) {
    if (key === "partial-delivered" || key === "partial-delivery") await markPartial(order.id, courier === "CARRYBEE" ? "Carrybee" : "Steadfast")
    else if (key === "delivered") next = "DELIVERED"
    else if (key === "returned" || key === "returned-to-merchant") next = "RETURNED"
    else if (!key.startsWith("cancel") && ["PENDING", "CONFIRMED"].includes(order.status)) next = "PROCESSING"
  }
  if (next) {
    await prisma.order.update({ where: { id: order.id }, data: { status: next, ...(next === "DELIVERED" ? { paymentStatus: "PAID" } : {}) } })
    await prisma.orderStatusLog.create({ data: { orderId: order.id, status: next, note: `Linked a parcel booked outside the site (${raw})` } })
  }
  return { order: order.orderNumber, ok: true, message: `Linked. Courier says ${raw.replace(/_/g, " ")}` }
}
