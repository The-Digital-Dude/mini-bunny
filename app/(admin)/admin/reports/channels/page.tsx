import Link from "next/link"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import { CHANNEL_COLOR, CHANNEL_LABEL } from "@/lib/channels"
import SendSummaryButton from "@/components/admin/SendSummaryButton"

export const dynamic = "force-dynamic"

const RANGES: Record<string, { label: string; days: number }> = {
  "7": { label: "7 days", days: 7 },
  "30": { label: "30 days", days: 30 },
  "90": { label: "90 days", days: 90 },
}

export default async function ChannelReport({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const { range = "30" } = await searchParams
  const days = (RANGES[range] || RANGES["30"]).days
  const since = new Date(Date.now() - days * 86400000)

  const rows = await prisma.order.groupBy({
    by: ["channel"],
    where: { createdAt: { gte: since }, status: { not: "CANCELLED" } },
    _count: { _all: true },
    _sum: { total: true, amountPaid: true, subtotal: true, discount: true },
  })

  // cost of goods per channel, from each sold variant's cost price
  const items = await prisma.orderItem.findMany({
    where: { order: { createdAt: { gte: since }, status: { not: "CANCELLED" } } },
    select: { quantity: true, variant: { select: { costPrice: true } }, order: { select: { channel: true } } },
  })
  const cogsBy: Record<string, number> = {}
  let missingCost = 0
  for (const it of items) {
    const cost = Number(it.variant?.costPrice || 0)
    if (!cost) missingCost += 1
    cogsBy[it.order.channel] = (cogsBy[it.order.channel] || 0) + cost * it.quantity
  }
  // profit = items sold (after discount, shipping excluded) minus cost of goods
  const profitOf = (r: (typeof rows)[number]) =>
    Number(r._sum.subtotal || 0) - Number(r._sum.discount || 0) - (cogsBy[r.channel] || 0)
  const totalAll = rows.reduce((s, r) => s + Number(r._sum.total || 0), 0)
  const profitAll = rows.reduce((s, r) => s + profitOf(r), 0)
  const dueAll = rows.reduce((s, r) => s + (Number(r._sum.total || 0) - Number(r._sum.amountPaid || 0)), 0)
  rows.sort((a, b) => Number(b._sum.total || 0) - Number(a._sum.total || 0))
  const money = (n: number) => `৳${Math.round(n).toLocaleString()}`

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Sales and profit by channel</h1>
          <p className="text-sm text-muted-foreground">Where your orders come from, last {days} days (cancelled excluded).</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <SendSummaryButton />
          {Object.entries(RANGES).map(([k, v]) => (
            <Link key={k} href={`/admin/reports/channels?range=${k}`} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${k === String(days) ? "bg-[#0D4478] text-white" : "bg-white"}`}>
              {v.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:max-w-2xl">
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">Total sales</p><p className="text-2xl font-extrabold">{money(totalAll)}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">Unpaid / due</p><p className="text-2xl font-extrabold text-amber-700">{money(dueAll)}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">Profit (after cost)</p><p className={`text-2xl font-extrabold ${profitAll < 0 ? "text-red-600" : "text-green-700"}`}>{money(profitAll)}</p></div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-muted-foreground">
            <tr><th className="p-3">Channel</th><th className="p-3 text-right">Orders</th><th className="p-3 text-right">Sales</th><th className="p-3 text-right">Profit</th><th className="p-3 text-right">Margin</th><th className="p-3 text-right">Avg order</th><th className="p-3 text-right">Share</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">No orders in this period.</td></tr>}
            {rows.map((r) => {
              const sales = Number(r._sum.total || 0)
              const profit = profitOf(r)
              const net = Number(r._sum.subtotal || 0) - Number(r._sum.discount || 0)
              return (
                <tr key={r.channel} className="border-t">
                  <td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${CHANNEL_COLOR[r.channel] || CHANNEL_COLOR.OTHER}`}>{CHANNEL_LABEL[r.channel] || r.channel}</span></td>
                  <td className="p-3 text-right">{r._count._all}</td>
                  <td className="p-3 text-right font-bold">{money(sales)}</td>
                  <td className={`p-3 text-right font-semibold ${profit < 0 ? "text-red-600" : "text-green-700"}`}>{money(profit)}</td>
                  <td className="p-3 text-right">{net > 0 ? Math.round((profit / net) * 100) : 0}%</td>
                  <td className="p-3 text-right">{money(sales / r._count._all)}</td>
                  <td className="p-3 text-right">{totalAll ? Math.round((sales / totalAll) * 100) : 0}%</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Profit = items sold after discount, minus each variant&apos;s cost price (shipping excluded).
        {missingCost > 0 && ` ${missingCost} sold item line${missingCost > 1 ? "s have" : " has"} no cost price and count as ৳0 cost.`}
      </p>
    </div>
  )
}
