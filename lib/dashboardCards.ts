import prisma from "@/lib/prisma"
import { bdDate } from "@/lib/bdTime"
import { heldQty } from "@/lib/orderAdmin"
import { reorderRows } from "@/lib/reorder"
import { cartReminderSettings } from "@/lib/cartReminder"
import { cartWhatsAppLink } from "@/lib/cartWhatsApp"

const DAY = 86_400_000
const sum = <T>(rows: T[], f: (r: T) => number) => rows.reduce((s, r) => s + f(r), 0)
const named = (v: { size: string; color: string; product: { name: string } }) =>
  [v.product.name, [v.size, v.color].filter((x) => x && x !== "Default" && x !== "One Size").join(" / ")].filter(Boolean).join(", ")

/** The figures behind the dashboard cards, shared by the website and the app. Admins only. */
export async function dashboardCards(now = new Date()) {
  const todayStart = new Date(`${bdDate(now)}T00:00:00+06:00`)
  const monthStart = new Date(`${bdDate(now).slice(0, 8)}01T00:00:00+06:00`)
  const sold = { notIn: ["CANCELLED", "RETURNED"] as ("CANCELLED" | "RETURNED")[] }
  const carts = { isRecovered: false, phone: { not: null }, updatedAt: { gte: new Date(now.getTime() - 7 * DAY), lte: new Date(now.getTime() - 3_600_000) } }

  const [monthOrders, todayOrders, monthExpenses, codOpen, owed, outcomes, weekItems, reorder, cartCount, cartRows, noPhoto, noCost, reminderRows] = await Promise.all([
    prisma.order.findMany({ where: { createdAt: { gte: monthStart }, status: { in: ["DELIVERED", "PARTIALLY_DELIVERED"] } }, include: { items: true, delivery: true } }),
    prisma.order.findMany({ where: { createdAt: { gte: todayStart }, status: sold }, include: { items: true } }),
    prisma.expense.findMany({ where: { date: { gte: monthStart } }, select: { amount: true, date: true } }),
    prisma.order.findMany({ where: { paymentMethod: "COD", paymentStatus: { not: "PAID" }, status: { in: ["SHIPPED", "DELIVERED"] } }, select: { status: true, total: true, amountPaid: true } }),
    prisma.order.findMany({ where: { status: { not: "CANCELLED" }, paymentStatus: { in: ["UNPAID", "PARTIAL"] }, paymentMethod: { not: "COD" } }, select: { total: true, amountPaid: true } }),
    prisma.order.groupBy({ by: ["status"], where: { createdAt: { gte: monthStart }, status: { in: ["DELIVERED", "PARTIALLY_DELIVERED", "RETURNED"] } }, _count: true }),
    prisma.orderItem.groupBy({ by: ["productId"], where: { order: { createdAt: { gte: new Date(todayStart.getTime() - 6 * DAY) }, status: sold } }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
    reorderRows(30, 30),
    prisma.abandonedCart.count({ where: carts }),
    prisma.abandonedCart.findMany({ where: carts, orderBy: { updatedAt: "desc" }, take: 3, select: { id: true, name: true, phone: true, subtotal: true, sessionId: true, items: true } }),
    prisma.product.count({ where: { isActive: true, images: { none: {} } } }),
    prisma.product.count({ where: { isActive: true, variants: { some: { costPrice: { lte: 0 } } } } }),
    prisma.setting.findMany({ where: { key: { startsWith: "abandoned_" } } }),
  ])

  const variantIds = [...new Set([...monthOrders, ...todayOrders].flatMap((o) => o.items.map((i) => i.variantId)))]
  const [variants, products] = await Promise.all([
    prisma.productVariant.findMany({ where: { id: { in: variantIds } }, select: { id: true, costPrice: true } }),
    prisma.product.findMany({ where: { id: { in: weekItems.map((i) => i.productId) } }, select: { id: true, name: true, variants: { select: { stock: true } } } }),
  ])
  const cost = new Map(variants.map((v) => [v.id, Number(v.costPrice)]))
  const goods = (o: (typeof todayOrders)[number]) => sum(o.items, (i) => (cost.get(i.variantId) || 0) * heldQty(i))

  // month: delivered sales less goods, courier fees and expenses, as on the Profit page
  const month = sum(monthOrders, (o) => (o.partialItemsConfirmed ? Number(o.partialCollectedAmount || 0) : Number(o.total)) - goods(o) - Number(o.delivery?.charge || 0))
    - sum(monthExpenses, (e) => Number(e.amount))
  // today: nothing is delivered yet, so it is what today's orders would earn before courier fees
  const today = sum(todayOrders, (o) => Number(o.total) - goods(o)) - sum(monthExpenses.filter((e) => e.date >= todayStart), (e) => Number(e.amount))

  const balance = (o: { total: unknown; amountPaid: unknown }) => Math.max(0, Number(o.total) - Number(o.amountPaid))
  const dues = owed.map(balance).filter((n) => n > 0)
  const count = (s: string) => outcomes.find((o) => o.status === s)?._count ?? 0
  const returned = count("RETURNED")
  const finished = returned + count("DELIVERED") + count("PARTIALLY_DELIVERED")

  const reminder = cartReminderSettings(reminderRows).abandoned_whatsapp_message

  return {
    profit: { today: Math.round(today), month: Math.round(month), costMissing: variants.some((v) => !Number(v.costPrice)) },
    cod: { onRoad: sum(codOpen.filter((o) => o.status === "SHIPPED"), balance), delivered: sum(codOpen.filter((o) => o.status === "DELIVERED"), balance), parcels: codOpen.length },
    dues: { total: sum(dues, (n) => n), count: dues.length },
    returns: { returned, finished, rate: finished ? Math.round((returned / finished) * 100) : 0 },
    best: weekItems.flatMap((i) => {
      const p = products.find((x) => x.id === i.productId)
      return p ? [{ id: p.id, name: p.name, sold: i._sum.quantity ?? 0, stock: sum(p.variants, (v) => v.stock) }] : []
    }),
    reorder: { count: reorder.length, rows: reorder.slice(0, 4).map((r) => ({ id: r.v.id, name: named(r.v), stock: r.v.stock, suggested: r.suggested })) },
    carts: { count: cartCount, rows: cartRows.map((c) => ({ id: c.id, name: c.name || "No name", phone: c.phone!, total: Number(c.subtotal), whatsapp: cartWhatsAppLink(reminder, { ...c, phone: c.phone! }) })) },
    missing: { noPhoto, noCost },
  }
}
export type DashboardCards = Awaited<ReturnType<typeof dashboardCards>>
