import prisma from "@/lib/prisma"
import { parseAlertSettings, type AlertSettings } from "@/lib/alertSettings"
import { sendMail } from "@/lib/email"
import { sendAppPush } from "@/lib/appPush"

export type Alert = { id: string; type: string; title: string; message: string; href: string; severity: string }

const DAY = 86_400_000
const ago = (days: number) => new Date(Date.now() - days * DAY)
const taka = (n: unknown) => `৳${Number(n).toLocaleString("en-BD")}`

export async function getAlertSettings(): Promise<AlertSettings> {
  const row = await prisma.setting.findUnique({ where: { key: "alert_settings" } })
  return parseAlertSettings(row?.value)
}

/** Everything that is worth telling the admin about right now. */
async function currentAlerts(s: AlertSettings): Promise<Alert[]> {
  const order = { select: { id: true, orderNumber: true, shippingName: true, total: true } }
  const out: Alert[] = []
  const add = (id: string, type: string, title: string, message: string, href: string, severity = "warning") =>
    out.push({ id, type, title, message, href, severity })
  const link = (id: string) => `/admin/orders/${id}`

  const [recent, partial, courier, held, unbooked, unfinished] = await Promise.all([
    prisma.order.findMany({ where: { channel: "WEBSITE", status: { not: "CANCELLED" }, createdAt: { gte: ago(3), lte: ago(-1) } }, ...order, take: 30, orderBy: { createdAt: "desc" } }),
    prisma.order.findMany({ where: { status: "PARTIALLY_DELIVERED", partialItemsConfirmed: false }, ...order, take: 30 }),
    prisma.orderStatusLog.findMany({ where: { createdAt: { gte: ago(3) }, status: { in: ["DELIVERED", "RETURNED", "CANCELLED"] }, order: { delivery: { isNot: null } } }, include: { order }, take: 40, orderBy: { createdAt: "desc" } }),
    prisma.order.findMany({ where: { status: "SHIPPED", delivery: { status: { contains: "hold", mode: "insensitive" } } }, ...order, take: 30 }),
    // updatedAt, not createdAt: imported orders carry their sheet date
    prisma.order.findMany({ where: { status: { in: ["CONFIRMED", "PROCESSING"] }, delivery: null, channel: { not: "POS" }, updatedAt: { lt: ago(s.bookDays) } }, ...order, take: 200 }),
    prisma.order.findMany({ where: { status: "SHIPPED", updatedAt: { lt: ago(s.shipDays) } }, ...order, take: 200 }),
  ])
  for (const o of recent) add(`order-${o.id}`, "order", `New order ${o.orderNumber}`, `${o.shippingName} · ${taka(o.total)}`, link(o.id))
  for (const o of partial) add(`partial-${o.id}`, "return", `Partial delivery ${o.orderNumber}`, "Record which items the customer kept", link(o.id))
  for (const l of courier) {
    add(`courier-${l.orderId}-${l.status}`, "courier", `${l.order.orderNumber} ${l.status.toLowerCase()}`, `${l.order.shippingName} · ${taka(l.order.total)}`, link(l.orderId), l.status === "DELIVERED" ? "info" : "danger")
  }
  for (const o of held) add(`held-${o.id}`, "courier", `${o.orderNumber} is on hold`, "The courier is holding this parcel; call the customer", link(o.id), "danger")
  // one summary each, so a large backlog does not flood the bell
  if (unbooked.length) add("stuck-book", "stuck", `${unbooked.length} order(s) not booked`, `Confirmed over ${s.bookDays} day(s) ago with no courier`, "/admin/orders?status=CONFIRMED")
  if (unfinished.length) add("stuck-ship", "stuck", `${unfinished.length} parcel(s) with no result`, `Shipped over ${s.shipDays} day(s) ago`, "/admin/orders?status=SHIPPED")

  const unreadContact = await prisma.contactMessage.count({ where: { isRead: false } })
  if (unreadContact) add("contact", "message", `${unreadContact} unread message(s)`, "From the contact form", "/admin/contact", "info")

  const active = { product: { isActive: true } }
  const [outCount, lowCount, returns, exchangeItems, refunds, gifts, reviews, questions, stockAsks, carts] = await Promise.all([
    prisma.productVariant.count({ where: { stock: 0, ...active } }),
    prisma.productVariant.count({ where: { stock: { gt: 0, lte: s.lowStock }, ...active } }),
    prisma.returnRequest.count({ where: { status: "PENDING" } }),
    prisma.order.count({ where: { orderType: "EXCHANGE", status: "DELIVERED", exchangeReturnStatus: "PENDING_PICKUP", updatedAt: { lt: ago(3) } } }),
    prisma.order.count({ where: { orderType: "EXCHANGE", status: { not: "CANCELLED" }, exchangeReturnStatus: "RECEIVED", exchangeRefundAmount: { gt: 0 }, exchangeRefundPaidAt: null } }),
    prisma.giftCard.count({ where: { paymentStatus: "PENDING_VERIFICATION" } }),
    prisma.review.count({ where: { isApproved: false } }),
    prisma.reviewQA.count({ where: { answer: null } }),
    prisma.stockAlert.count({ where: { notified: false } }),
    prisma.abandonedCart.findMany({ where: { isRecovered: false, phone: { not: null }, updatedAt: { gte: ago(3), lt: ago(1 / 24) } }, take: 20, orderBy: { updatedAt: "desc" } }),
  ])
  if (outCount) add("stock-out", "inventory", `${outCount} option(s) out of stock`, "Restock or hide them", "/admin/inventory", "danger")
  if (lowCount) add("stock-low", "inventory", `${lowCount} option(s) low on stock`, `${s.lowStock} or fewer left`, "/admin/inventory")
  if (returns) add("returns", "return", `${returns} return request(s)`, "Waiting for your approval", "/admin/returns", "info")
  if (exchangeItems) add("exchange-items", "return", `${exchangeItems} exchanged item(s) not received`, "Delivered over 3 days ago", "/admin/orders")
  if (refunds) add("exchange-refunds", "return", `${refunds} exchange refund(s) owed`, "The new items cost less than the returned ones", "/admin/orders")
  if (gifts) add("gift-cards", "gift_card", `${gifts} gift card payment(s)`, "Manual payment verification required", "/admin/gift-cards")
  if (reviews) add("reviews", "message", `${reviews} review(s) to approve`, "New customer reviews", "/admin/reviews", "info")
  if (questions) add("questions", "message", `${questions} product question(s)`, "Waiting for an answer", "/admin/qa", "info")
  if (stockAsks) add("stock-asks", "message", `${stockAsks} back-in-stock request(s)`, "Customers waiting for items", "/admin/stock-alerts", "info")
  for (const c of carts) add(`cart-${c.id}`, "cart", `Abandoned cart: ${c.name || c.phone}`, `${taka(c.subtotal)} · ${c.phone}`, "/admin/abandoned-carts", "info")

  return out.filter((a) => !s.off.includes(a.type))
}

/** Save what is new, email the important ones if switched on. */
export async function syncAlerts() {
  const settings = await getAlertSettings()
  const all = await currentAlerts(settings)
  // the title holds the count, so a changed number counts as a new alert
  const keyOf = (a: Alert) => `${a.id}|${a.title}`
  const known = new Set((await prisma.adminNotification.findMany({ where: { key: { in: all.map(keyOf) } }, select: { key: true } })).map((n) => n.key))
  const fresh = all.filter((a) => !known.has(keyOf(a)))
  if (!fresh.length) return
  await prisma.adminNotification.updateMany({ where: { groupId: { in: fresh.map((a) => a.id) }, readAt: null }, data: { readAt: new Date() } })
  const added: Alert[] = []
  for (const a of fresh) {
    const r = await prisma.adminNotification.createMany({
      data: [{ key: keyOf(a), groupId: a.id, type: a.type, title: a.title, message: a.message, href: a.href, severity: a.severity }],
      skipDuplicates: true,
    })
    if (r.count) added.push(a)
  }
  await sendAppPush(added).catch((e) => console.error("App notification failed", e))
  const important = added.filter((a) => a.severity === "danger" || a.type === "order")
  if (!settings.email || !important.length) return
  const to = (await prisma.setting.findUnique({ where: { key: "support_email" } }))?.value
  if (!to) return
  const esc = (t: string) => t.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!)
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://minibunnybd.com"
  await sendMail(to, important.length === 1 ? important[0].title : `${important.length} store alerts`,
    important.map((a) => `<p><a href="${site}${a.href}"><b>${esc(a.title)}</b></a><br>${esc(a.message)}</p>`).join("")
  ).catch((e) => console.error("Alert email failed", e))
}
