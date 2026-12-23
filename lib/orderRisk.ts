import prisma from "@/lib/prisma"
import { getCustomerRisk } from "@/lib/customerRisk"

export type OrderWarning = { level: "high" | "medium"; text: string }

const BD_MOBILE = /^(?:\+?88)?01[3-9]\d{8}$/
const FIRST_ORDER_COD_LIMIT = 5000

type OrderLike = {
  id: string
  createdAt: Date | string
  shippingPhone: string
  shippingAddress?: string | null
  paymentMethod: string
  total: any
  channel?: string | null
}

/**
 * Checks a single order for fake-order signals before the parcel is shipped.
 * Uses only our own order history. Warnings are advice for the admin, not blocks.
 */
export async function getOrderWarnings(order: OrderLike): Promise<OrderWarning[]> {
  const warnings: OrderWarning[] = []
  const phone = (order.shippingPhone || "").replace(/[\s-]/g, "")
  const created = new Date(order.createdAt)

  if (!BD_MOBILE.test(phone)) {
    warnings.push({ level: "high", text: "The phone number does not look like a valid Bangladesh mobile number. Call or message to confirm before shipping." })
  }

  const dayAgo = new Date(created.getTime() - 24 * 3600 * 1000)
  const sameDay = await prisma.order.count({
    where: { shippingPhone: order.shippingPhone, id: { not: order.id }, createdAt: { gte: dayAgo, lte: created }, status: { not: "CANCELLED" } },
  })
  if (sameDay >= 2) warnings.push({ level: "high", text: `${sameDay + 1} orders from this phone number within 24 hours. Check they are not duplicates or a test.` })
  else if (sameDay === 1) warnings.push({ level: "medium", text: "Another order from this phone number in the last 24 hours. It may be a duplicate." })

  if (order.shippingAddress && order.shippingAddress.trim().length > 8) {
    const weekAgo = new Date(created.getTime() - 7 * 24 * 3600 * 1000)
    const others = await prisma.order.findMany({
      where: { shippingAddress: order.shippingAddress, shippingPhone: { not: order.shippingPhone }, id: { not: order.id }, createdAt: { gte: weekAgo }, status: { not: "CANCELLED" } },
      select: { shippingPhone: true },
      take: 20,
    })
    const phones = new Set(others.map((o) => o.shippingPhone))
    if (phones.size >= 1) warnings.push({ level: "medium", text: `The same address was used with ${phones.size} other phone number${phones.size > 1 ? "s" : ""} this week.` })
  }

  const repeat = await prisma.orderItem.findFirst({
    where: {
      order: { shippingPhone: order.shippingPhone, id: { not: order.id }, status: { not: "CANCELLED" }, orderType: "REGULAR", createdAt: { gte: new Date(created.getTime() - 7 * 86_400_000), lte: new Date(created.getTime() + 7 * 86_400_000) } },
      variantId: { in: (await prisma.orderItem.findMany({ where: { orderId: order.id }, select: { variantId: true } })).map((i) => i.variantId) },
    },
    select: { productName: true, order: { select: { orderNumber: true } } },
  })
  if (repeat) warnings.push({ level: "high", text: `Possible duplicate: ${repeat.productName} is also on order ${repeat.order.orderNumber} from this phone number.` })

  const risk = await getCustomerRisk(order.shippingPhone).catch(() => null)
  if (risk) {
    if (risk.riskLevel === "HIGH") warnings.push({ level: "high", text: `Past orders from this number mostly failed: ${risk.delivered} delivered, ${risk.returnedOrCancelled} returned or cancelled.` })
    else if (risk.riskLevel === "MEDIUM") warnings.push({ level: "medium", text: `Mixed delivery history: ${risk.delivered} delivered, ${risk.returnedOrCancelled} returned or cancelled.` })
    const isCod = order.paymentMethod === "COD"
    if (isCod && risk.delivered === 0 && Number(order.total) >= FIRST_ORDER_COD_LIMIT && order.channel !== "POS") {
      warnings.push({ level: "medium", text: `First-time customer with a cash-on-delivery order of ৳${Math.round(Number(order.total)).toLocaleString()}. Consider asking for a small advance.` })
    }
  }
  return warnings
}

/** For the orders list: id -> the other order number that repeats one of its items. */
export async function findDuplicates(orderIds: string[]): Promise<Record<string, string>> {
  const mine = await prisma.order.findMany({
    where: { id: { in: orderIds }, status: { not: "CANCELLED" }, orderType: "REGULAR" },
    select: { id: true, shippingPhone: true, createdAt: true, items: { select: { variantId: true } } },
  })
  const others = await prisma.order.findMany({
    where: { shippingPhone: { in: mine.map((o) => o.shippingPhone).filter((p) => p.length >= 11) }, status: { not: "CANCELLED" }, orderType: "REGULAR" },
    select: { id: true, orderNumber: true, shippingPhone: true, createdAt: true, items: { select: { variantId: true } } },
  })
  const found: Record<string, string> = {}
  for (const o of mine) {
    const items = new Set(o.items.map((i) => i.variantId))
    const match = others.find((x) => x.id !== o.id && x.shippingPhone === o.shippingPhone
      && Math.abs(x.createdAt.getTime() - o.createdAt.getTime()) <= 7 * 86_400_000
      && x.items.some((i) => items.has(i.variantId)))
    if (match) found[o.id] = match.orderNumber
  }
  return found
}
