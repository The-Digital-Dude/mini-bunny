import prisma from "@/lib/prisma"
import { sendMail } from "@/lib/email"
import { APP_URL } from "@/lib/appUrl"

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000 // Bangladesh is UTC+6, no DST

/** Start/end (as real instants) of the previous calendar day in Dhaka. */
export function yesterdayRangeDhaka(now = new Date()) {
  const dhakaNow = new Date(now.getTime() + DHAKA_OFFSET_MS)
  const startOfTodayDhaka = Date.UTC(dhakaNow.getUTCFullYear(), dhakaNow.getUTCMonth(), dhakaNow.getUTCDate())
  const start = new Date(startOfTodayDhaka - 86400000 - DHAKA_OFFSET_MS)
  const end = new Date(startOfTodayDhaka - DHAKA_OFFSET_MS)
  const label = new Date(startOfTodayDhaka - 86400000).toISOString().slice(0, 10)
  return { start, end, label }
}

export type DailySummary = Awaited<ReturnType<typeof buildDailySummary>>

export async function buildDailySummary(now = new Date()) {
  const { start, end, label } = yesterdayRangeDhaka(now)
  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: start, lt: end }, status: { notIn: ["CANCELLED", "RETURNED"] } },
    select: {
      id: true, total: true, subtotal: true, discount: true, channel: true,
      items: { select: { quantity: true, price: true, productName: true, variant: { select: { costPrice: true } } } },
    },
  })

  let sales = 0
  let profit = 0
  const byChannel: Record<string, { orders: number; sales: number }> = {}
  const byProduct: Record<string, { units: number; revenue: number }> = {}
  for (const o of orders) {
    const total = Number(o.total)
    sales += total
    const ch = o.channel || "WEBSITE"
    byChannel[ch] = byChannel[ch] || { orders: 0, sales: 0 }
    byChannel[ch].orders += 1
    byChannel[ch].sales += total
    let itemsSum = 0
    let cogs = 0
    for (const it of o.items) {
      const line = Number(it.price) * it.quantity
      itemsSum += line
      cogs += Number(it.variant?.costPrice || 0) * it.quantity
      const p = (byProduct[it.productName] = byProduct[it.productName] || { units: 0, revenue: 0 })
      p.units += it.quantity
      p.revenue += line
    }
    profit += itemsSum - Number(o.discount || 0) - cogs
  }

  const [cancelled, lowStock, outOfStock, dueAgg] = await Promise.all([
    prisma.order.count({ where: { createdAt: { gte: start, lt: end }, status: { in: ["CANCELLED", "RETURNED"] } } }),
    prisma.productVariant.count({ where: { stock: { gt: 0, lte: 5 }, product: { isActive: true } } }),
    prisma.productVariant.count({ where: { stock: 0, product: { isActive: true } } }),
    prisma.order.aggregate({
      where: { paymentStatus: { not: "PAID" }, status: { notIn: ["CANCELLED", "RETURNED"] }, channel: { not: "WEBSITE" } },
      _sum: { total: true, amountPaid: true },
    }),
  ])

  const topProducts = Object.entries(byProduct)
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)

  return {
    label,
    orders: orders.length,
    sales,
    profit,
    avgOrder: orders.length ? sales / orders.length : 0,
    cancelled,
    lowStock,
    outOfStock,
    dueTotal: Math.max(0, Number(dueAgg._sum?.total || 0) - Number(dueAgg._sum?.amountPaid || 0)),
    byChannel: Object.entries(byChannel).map(([channel, v]) => ({ channel, ...v })).sort((a, b) => b.sales - a.sales),
    topProducts,
  }
}

const money = (n: number) => `৳${Math.round(n).toLocaleString()}`

export function renderDailySummaryHtml(s: DailySummary) {
  const row = (a: string, b: string) => `<tr><td style="padding:6px 0;color:#555">${a}</td><td style="padding:6px 0;text-align:right;font-weight:700">${b}</td></tr>`
  return `<div style="font-family:sans-serif;max-width:560px;margin:0 auto">
    <div style="background:#1F74B2;padding:20px 28px"><p style="color:#fff;font-weight:700;letter-spacing:.1em;margin:0">MINI BUNNY — DAILY SUMMARY</p><p style="color:#fff;margin:4px 0 0;font-size:13px">${s.label}</p></div>
    <div style="padding:24px 28px">
      <table style="width:100%;border-collapse:collapse">
        ${row("Orders", String(s.orders))}${row("Sales", money(s.sales))}${row("Estimated profit", money(s.profit))}
        ${row("Average order", money(s.avgOrder))}${row("Cancelled / returned", String(s.cancelled))}
      </table>
      ${s.byChannel.length ? `<h3 style="margin:22px 0 6px;font-size:14px">By channel</h3><table style="width:100%">${s.byChannel.map((c) => row(`${c.channel} (${c.orders})`, money(c.sales))).join("")}</table>` : ""}
      ${s.topProducts.length ? `<h3 style="margin:22px 0 6px;font-size:14px">Top products</h3><table style="width:100%">${s.topProducts.map((p) => row(`${p.name} ×${p.units}`, money(p.revenue))).join("")}</table>` : ""}
      <h3 style="margin:22px 0 6px;font-size:14px">Needs attention</h3>
      <table style="width:100%">${row("Low stock variants (≤5)", String(s.lowStock))}${row("Sold-out variants", String(s.outOfStock))}${row("Unpaid balances (baki)", money(s.dueTotal))}</table>
      <p style="margin-top:24px"><a href="${APP_URL}/admin" style="color:#0D4478;font-weight:600">Open admin</a></p>
    </div></div>`
}

export async function sendDailySummary(): Promise<{ sent: boolean; to?: string; summary: DailySummary }> {
  const summary = await buildDailySummary()
  const rows = await prisma.setting.findMany({ where: { key: { in: ["admin_notification_email", "support_email"] } } })
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  const to = s.admin_notification_email || s.support_email || process.env.BREVO_FROM_EMAIL
  if (!to) return { sent: false, summary }
  await sendMail(to, `Daily summary ${summary.label}: ${summary.orders} orders, ${money(summary.sales)}`, renderDailySummaryHtml(summary))
  return { sent: true, to, summary }
}
