import prisma from "@/lib/prisma"
import { heldQty } from "@/lib/orderAdmin"

// What each ad source earned: delivered sales less goods, courier fees and what was spent on ads.
// Ad spend is an ordinary expense (category "Ads") whose note starts with the source it paid for.

export const AD_CATEGORY = "Ads"
export const ALL_ADS = "All ads"

export type AdRow = { key: string; orders: number; delivered: number; failed: number; sales: number; goods: number; courier: number; spend: number }
const blank = (key: string): AdRow => ({ key, orders: 0, delivered: 0, failed: 0, sales: 0, goods: 0, courier: 0, spend: 0 })
export const profitOf = (r: AdRow) => r.sales - r.goods - r.courier - r.spend

export async function adReport(days: number) {
  const since = new Date(Date.now() - days * 86_400_000)
  const [orders, spends] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: since }, orderType: "REGULAR", channel: { not: "POS" } },
      select: { id: true, status: true, total: true, channel: true, channelRef: true, partialItemsConfirmed: true, partialCollectedAmount: true, delivery: { select: { charge: true } }, items: { select: { variantId: true, quantity: true, deliveredQuantity: true } } },
    }),
    prisma.expense.findMany({ where: { category: AD_CATEGORY, date: { gte: since } }, orderBy: { date: "desc" } }),
  ])
  const [events, variants] = await Promise.all([
    prisma.funnelEvent.findMany({ where: { event: "purchase", orderId: { in: orders.map((o) => o.id) } }, select: { orderId: true, metadata: true } }),
    prisma.productVariant.findMany({ where: { id: { in: [...new Set(orders.flatMap((o) => o.items.map((i) => i.variantId)))] } }, select: { id: true, costPrice: true } }),
  ])
  const source = new Map(events.map((e) => {
    let m: { source?: string; campaign?: string } = {}
    try { m = JSON.parse(e.metadata || "{}") } catch {}
    return [e.orderId, m.campaign ? `Campaign: ${m.campaign}` : m.source && m.source !== "DIRECT" ? `From ${m.source}` : ""]
  }))
  const cost = new Map(variants.map((v) => [v.id, Number(v.costPrice)]))
  const rows = new Map<string, AdRow>()
  const row = (key: string) => rows.get(key) ?? rows.set(key, blank(key)).get(key)!
  let noCost = 0
  for (const o of orders) {
    const key = o.channelRef?.startsWith("lp:") ? `Page /l/${o.channelRef.slice(3)}` : source.get(o.id) || (o.channel === "WEBSITE" ? "Website, no ad tag" : `Typed in: ${o.channel.toLowerCase()}`)
    const r = row(key)
    if (o.status !== "CANCELLED") r.orders++
    if (o.status === "RETURNED") {
      r.failed++
      r.courier += Number(o.delivery?.charge || 0)
    }
    if (o.status === "DELIVERED" || o.status === "PARTIALLY_DELIVERED") {
      r.delivered++
      r.sales += o.partialItemsConfirmed ? Number(o.partialCollectedAmount || 0) : Number(o.total)
      r.courier += Number(o.delivery?.charge || 0)
      for (const i of o.items) {
        const c = cost.get(i.variantId) || 0
        if (!c && heldQty(i)) noCost++
        r.goods += c * heldQty(i)
      }
    }
  }
  for (const s of spends) row(s.note?.split(" | ")[0] || ALL_ADS).spend += Number(s.amount)
  const list = [...rows.values()].sort((a, b) => b.spend - a.spend || b.orders - a.orders)
  const total = list.reduce((t, r) => ({ key: "Total", orders: t.orders + r.orders, delivered: t.delivered + r.delivered, failed: t.failed + r.failed, sales: t.sales + r.sales, goods: t.goods + r.goods, courier: t.courier + r.courier, spend: t.spend + r.spend }), blank("Total"))
  return { rows: list, total, noCost, spends: spends.map((s) => ({ id: s.id, amount: Number(s.amount), date: s.date.toISOString(), note: s.note || ALL_ADS })) }
}
