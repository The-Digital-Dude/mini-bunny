import Link from "next/link"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import { SOURCE_LABEL, SOURCE_ORDER, type TrafficSource } from "@/lib/trafficSource"

export const dynamic = "force-dynamic"

const RANGES: Record<string, number> = { "7": 7, "30": 30, "90": 90 }
const MAX_ROWS = 50000

const COLOR: Record<TrafficSource, string> = {
  FACEBOOK_ADS: "bg-blue-100 text-blue-800",
  GOOGLE_ADS: "bg-red-100 text-red-800",
  OTHER_ADS: "bg-orange-100 text-orange-800",
  ORGANIC_SEARCH: "bg-green-100 text-green-800",
  FACEBOOK: "bg-indigo-100 text-indigo-800",
  OTHER_SOCIAL: "bg-purple-100 text-purple-800",
  REFERRAL: "bg-amber-100 text-amber-800",
  DIRECT: "bg-slate-100 text-slate-700",
}

function parse(json: string | null): any {
  try {
    return json ? JSON.parse(json) : {}
  } catch {
    return {}
  }
}

export default async function TrafficReport({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const { range = "30" } = await searchParams
  const days = RANGES[range] || 30
  const since = new Date(Date.now() - days * 86400000)

  const [sessionRows, purchaseRows] = await Promise.all([
    prisma.funnelEvent.findMany({ where: { event: "session_start", createdAt: { gte: since } }, select: { metadata: true }, take: MAX_ROWS }),
    prisma.funnelEvent.findMany({ where: { event: "purchase", createdAt: { gte: since } }, select: { metadata: true }, take: MAX_ROWS }),
  ])

  const bySource: Record<string, { sessions: number; orders: number; revenue: number }> = {}
  const get = (k: string) => (bySource[k] ||= { sessions: 0, orders: 0, revenue: 0 })
  const campaigns: Record<string, number> = {}
  const referrers: Record<string, number> = {}
  const landings: Record<string, number> = {}

  for (const r of sessionRows) {
    const m = parse(r.metadata)
    get(m.source || "DIRECT").sessions += 1
    if (m.campaign) campaigns[m.campaign] = (campaigns[m.campaign] || 0) + 1
    if (m.referrerHost) referrers[m.referrerHost] = (referrers[m.referrerHost] || 0) + 1
    if (m.landing) landings[m.landing] = (landings[m.landing] || 0) + 1
  }
  for (const r of purchaseRows) {
    const m = parse(r.metadata)
    const row = get(m.source || "UNATTRIBUTED")
    row.orders += 1
    row.revenue += Number(m.total) || 0
  }

  const totalSessions = Object.values(bySource).reduce((s, r) => s + r.sessions, 0)
  const totalOrders = Object.values(bySource).reduce((s, r) => s + r.orders, 0)
  const totalRevenue = Object.values(bySource).reduce((s, r) => s + r.revenue, 0)
  const keys = [...SOURCE_ORDER.filter((k) => bySource[k]), ...Object.keys(bySource).filter((k) => !SOURCE_ORDER.includes(k as TrafficSource))]
  const money = (n: number) => `৳${Math.round(n).toLocaleString()}`
  const top = (o: Record<string, number>, n = 8) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n)
  const paidSessions = (bySource.FACEBOOK_ADS?.sessions || 0) + (bySource.GOOGLE_ADS?.sessions || 0) + (bySource.OTHER_ADS?.sessions || 0)
  const organicSessions = (bySource.ORGANIC_SEARCH?.sessions || 0) + (bySource.FACEBOOK?.sessions || 0)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Traffic analysis</h1>
          <p className="text-sm text-muted-foreground">Where visitors come from and which sources bring orders, last {days} days.</p>
        </div>
        <div className="flex gap-1.5">
          {Object.keys(RANGES).map((k) => (
            <Link key={k} href={`/admin/reports/traffic?range=${k}`} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${k === String(days) ? "bg-[#0D4478] text-white" : "bg-white"}`}>
              {k} days
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">Visits (sessions)</p><p className="text-2xl font-extrabold">{totalSessions.toLocaleString()}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">From ads</p><p className="text-2xl font-extrabold text-blue-700">{paidSessions.toLocaleString()}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">Organic (search + Facebook)</p><p className="text-2xl font-extrabold text-green-700">{organicSessions.toLocaleString()}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">Online orders / revenue</p><p className="text-2xl font-extrabold">{totalOrders} · {money(totalRevenue)}</p></div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full min-w-[620px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-muted-foreground">
            <tr><th className="p-3">Source</th><th className="p-3 text-right">Visits</th><th className="p-3 text-right">Share</th><th className="p-3 text-right">Orders</th><th className="p-3 text-right">Revenue</th><th className="p-3 text-right">Conversion</th></tr>
          </thead>
          <tbody>
            {keys.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No visits recorded yet. Tracking starts as soon as customers open the store.</td></tr>}
            {keys.map((k) => {
              const r = bySource[k]
              return (
                <tr key={k} className="border-t">
                  <td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${COLOR[k as TrafficSource] || "bg-slate-100 text-slate-700"}`}>{SOURCE_LABEL[k as TrafficSource] || (k === "UNATTRIBUTED" ? "Unknown source" : k)}</span></td>
                  <td className="p-3 text-right">{r.sessions.toLocaleString()}</td>
                  <td className="p-3 text-right">{totalSessions ? Math.round((r.sessions / totalSessions) * 100) : 0}%</td>
                  <td className="p-3 text-right">{r.orders}</td>
                  <td className="p-3 text-right font-bold">{money(r.revenue)}</td>
                  <td className="p-3 text-right">{r.sessions ? `${((r.orders / r.sessions) * 100).toFixed(1)}%` : "—"}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { title: "Top campaigns", data: top(campaigns), empty: "No campaign tags yet" },
          { title: "Top referring sites", data: top(referrers), empty: "No referrers yet" },
          { title: "Top landing pages", data: top(landings), empty: "No visits yet" },
        ].map((b) => (
          <div key={b.title} className="rounded-xl border bg-white p-4">
            <h2 className="text-sm font-bold mb-2">{b.title}</h2>
            {b.data.length === 0 ? (
              <p className="text-xs text-muted-foreground">{b.empty}</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {b.data.map(([name, n]) => (
                  <li key={name} className="flex justify-between gap-3"><span className="truncate">{name}</span><span className="font-semibold">{n}</span></li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-amber-50 border-amber-200 p-4 text-xs text-amber-900 space-y-1">
        <p className="font-bold">To count Facebook / Instagram ads as ads</p>
        <p>
          Facebook adds a click ID to every link click, including organic ones, so it can&apos;t tell ads apart on its own.
          In Ads Manager, add this to each ad&apos;s URL parameters:
        </p>
        <code className="block bg-white rounded px-2 py-1 border">utm_source=facebook&amp;utm_medium=paid&amp;utm_campaign=&#123;&#123;campaign.name&#125;&#125;</code>
        <p>Google Ads clicks are detected automatically. Visits and orders are counted from when this tracking was installed, and online orders only (not POS).</p>
      </div>
    </div>
  )
}
