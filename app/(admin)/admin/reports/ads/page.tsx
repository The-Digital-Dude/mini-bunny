import Link from "next/link"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { requireAdmin } from "@/lib/adminAuth"
import { adReport, ALL_ADS, profitOf } from "@/lib/adReport"
import { LANDING_PREFIX } from "@/lib/landing"
import AdSpend from "./AdSpend"

export const dynamic = "force-dynamic"

export default async function AdProfitPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const asked = Number((await searchParams).days)
  const days = [7, 30, 90].find((d) => d === asked) ?? 30
  const [report, pages] = await Promise.all([adReport(days), prisma.setting.findMany({ where: { key: { startsWith: LANDING_PREFIX } }, select: { key: true } })])
  const targets = [...new Set([ALL_ADS, ...pages.map((p) => `Page /l/${p.key.slice(LANDING_PREFIX.length)}`), ...report.rows.map((r) => r.key).filter((k) => !k.startsWith("Typed in"))])]
  const taka = (n: number) => `${n < 0 ? "−" : ""}৳${Math.abs(Math.round(n)).toLocaleString()}`

  return (
    <div className="space-y-4">
      <PageHeader title="Ad profit" description="Delivered sales less product cost, courier fees and ad spend, by where the order came from." />
      <div className="flex gap-2">
        {[7, 30, 90].map((d) => <Link key={d} href={`/admin/reports/ads?days=${d}`} aria-current={d === days ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-xl border px-4 text-sm font-medium ${d === days ? "border-primary bg-secondary text-primary" : "border-border"}`}>{d} days</Link>)}
      </div>
      <AdSpend targets={targets} spends={report.spends} />
      {report.noCost > 0 && <p className="text-sm text-destructive">{report.noCost} delivered item lines have no cost price, so profit looks higher than it is.</p>}
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-muted-foreground">{["Came from", "Orders", "Delivered", "Returned", "Sales", "Product cost", "Courier", "Ad spend", "Ad cost per order", "Profit"].map((h) => <th key={h} className="whitespace-nowrap p-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {[...report.rows, report.total].map((r) => (
              <tr key={r.key} className={`border-t border-border ${r.key === "Total" ? "font-bold" : ""}`}>
                <td className="p-3">{r.key}</td>
                <td className="p-3">{r.orders}</td>
                <td className="p-3">{r.delivered}</td>
                <td className="p-3">{r.failed}</td>
                <td className="p-3">{taka(r.sales)}</td>
                <td className="p-3">{taka(r.goods)}</td>
                <td className="p-3">{taka(r.courier)}</td>
                <td className="p-3">{taka(r.spend)}</td>
                <td className="p-3">{r.spend && r.orders ? taka(r.spend / r.orders) : "–"}</td>
                <td className={`p-3 ${profitOf(r) < 0 ? "text-destructive" : "text-success"}`}>{taka(profitOf(r))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">Orders still on the way are counted as orders but earn nothing until delivered. Tag ad links with utm_campaign to see each campaign.</p>
    </div>
  )
}
