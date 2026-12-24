import prisma from "@/lib/prisma"

// Buyers of things that run out (lotion, feeding items) who are likely due to buy again.

export const DEFAULT_REORDER_DAYS: Record<string, number> = { "daily-baby-care": 30 }
const EARLY = 3 // start reminding this many days before
const LATE = 21 // stop after this long, they have moved on

export async function reorderSettings() {
  const rows = await prisma.setting.findMany({ where: { key: { in: ["reorder_days", "reorder_email_on"] } } })
  const get = (k: string) => rows.find((r) => r.key === k)?.value
  let days = DEFAULT_REORDER_DAYS
  try { if (get("reorder_days")) days = JSON.parse(get("reorder_days")!) } catch {}
  return { days, emailOn: get("reorder_email_on") === "true" }
}

const digits = (phone: string) => phone.replace(/\D/g, "").slice(-11)
const DAY = 86_400_000

export type Reminder = {
  orderId: string
  orderNumber: string
  name: string
  phone: string
  email: string | null
  deliveredAt: string
  daysAgo: number
  overdueBy: number
  items: { name: string; slug: string }[]
}

export async function dueReminders(days: Record<string, number>): Promise<Reminder[]> {
  const periods = Object.values(days).filter((d) => d > 0)
  if (!periods.length) return []
  const since = new Date(Date.now() - (Math.max(...periods) + LATE + 30) * DAY)

  const [orders, later, done] = await Promise.all([
    prisma.order.findMany({
      where: { status: "DELIVERED", createdAt: { gte: since } },
      include: {
        user: { select: { email: true } },
        statusLogs: { where: { status: "DELIVERED" }, orderBy: { createdAt: "asc" }, take: 1 },
        items: { include: { product: { select: { id: true, name: true, slug: true, isActive: true, category: { select: { slug: true, parent: { select: { slug: true } } } } } } } },
      },
    }),
    // anything bought since, so nobody is reminded of what they already re-ordered
    prisma.order.findMany({
      where: { createdAt: { gte: since }, status: { notIn: ["CANCELLED", "RETURNED"] } },
      select: { shippingPhone: true, createdAt: true, items: { select: { productId: true } } },
    }),
    prisma.setting.findMany({ where: { key: { startsWith: "reorder_done:" } }, select: { key: true } }),
  ])

  const skip = new Set(done.map((d) => d.key.slice("reorder_done:".length)))
  const due: Reminder[] = []
  for (const order of orders) {
    if (skip.has(order.id) || !order.shippingPhone) continue
    const deliveredAt = order.statusLogs[0]?.createdAt ?? order.updatedAt
    const daysAgo = Math.floor((Date.now() - deliveredAt.getTime()) / DAY)
    const items: Reminder["items"] = []
    let overdueBy = -Infinity
    for (const item of order.items) {
      const cat = item.product.category
      const period = days[cat?.slug ?? ""] || days[cat?.parent?.slug ?? ""]
      if (!period || !item.product.isActive || daysAgo < period - EARLY || daysAgo > period + LATE) continue
      const again = later.some((o) => o.createdAt > order.createdAt && digits(o.shippingPhone) === digits(order.shippingPhone) && o.items.some((i) => i.productId === item.productId))
      if (again) continue
      items.push({ name: item.product.name, slug: item.product.slug })
      overdueBy = Math.max(overdueBy, daysAgo - period)
    }
    if (items.length) {
      due.push({
        orderId: order.id, orderNumber: order.orderNumber, name: order.shippingName, phone: order.shippingPhone,
        email: order.user?.email ?? order.guestEmail, deliveredAt: deliveredAt.toISOString(), daysAgo, overdueBy, items,
      })
    }
  }
  return due.sort((a, b) => b.overdueBy - a.overdueBy)
}
