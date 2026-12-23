import type { Prisma } from "@prisma/client"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { addStock, takeStock } from "@/lib/stock"
import { sendOrderStatusUpdate } from "@/lib/email"
import { sendSms } from "@/lib/sms"
import { buildWaLink } from "@/lib/whatsapp"

/** Orders in these states no longer hold any stock. */
export const RELEASED = ["CANCELLED", "RETURNED"]

export class OrderError extends Error {}

/** Units an order still holds: after a partial delivery the rest is already back in stock. */
export const heldQty = (i: { quantity: number; deliveredQuantity?: number | null }) => i.deliveredQuantity ?? i.quantity

/** Returns the items to stock on cancelling, and takes them again if a cancelled order is revived. */
export async function moveStockForStatus(
  tx: Prisma.TransactionClient,
  order: { id: string; status: string; items: { variantId: string; quantity: number; productName: string; deliveredQuantity?: number | null }[] },
  next: string,
) {
  const held = !RELEASED.includes(order.status)
  if (next === "CANCELLED" && held) {
    for (const i of order.items) await addStock(tx, i.variantId, heldQty(i), "SALE_CANCELLED", order.id)
  } else if (order.status === "CANCELLED" && !RELEASED.includes(next)) {
    for (const i of order.items) {
      if (!(await takeStock(tx, i.variantId, heldQty(i), "SALE", order.id))) {
        throw new OrderError(`Not enough stock of "${i.productName}" to bring this order back`)
      }
    }
  }
}

export async function cancelOrder(id: string, reason?: string) {
  const order = await prisma.$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id }, include: { items: true, user: true } })
    if (!current) throw new OrderError("Order not found")
    if (current.status === "CANCELLED") throw new OrderError("Order is already cancelled")
    await moveStockForStatus(tx, current, "CANCELLED")
    await tx.order.update({ where: { id }, data: { status: "CANCELLED", exchangeReturnStatus: null } })
    await tx.orderStatusLog.create({
      data: { orderId: id, status: "CANCELLED", note: reason ? `Cancelled by admin: ${reason}` : "Cancelled by admin" },
    })
    return current
  }, { timeout: 30000 })
  revalidatePath("/", "layout")
  return order
}

/** Email and SMS the customer, and give back a WhatsApp link for the admin to send by hand. */
export function tellCustomer(
  order: { orderNumber: string; shippingName: string; shippingPhone: string; guestEmail: string | null; user?: { email: string | null } | null },
  status: string,
  message: string,
) {
  const to = order.user?.email || order.guestEmail
  if (to) sendOrderStatusUpdate({ to, customerName: order.shippingName, orderNumber: order.orderNumber, status, note: message }).catch(() => {})
  if (!order.shippingPhone) return null
  const text = `Mini Bunny: ${message}`
  sendSms(order.shippingPhone, text).catch(() => {})
  return buildWaLink(order.shippingPhone, `Assalamu Alaikum ${order.shippingName}, ${message}`)
}
