import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { pageSize } from "@/lib/pageSize"
import AdminPagination from "@/components/admin/AdminPagination"
import Link from "next/link"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { heldQty } from "@/lib/orderAdmin"
import { Button } from "@/components/admin/ui/Button"
import CostInput from "./CostInput"

export const dynamic = "force-dynamic"
const box = "rounded-2xl border border-border bg-card p-4 text-sm"
const money = (n: number) => `৳${Math.round(n).toLocaleString("en-BD")}`
const AD = /ad|market|facebook|boost|promot/i

export default async function ProfitPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; page?: string }> }) {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const sp = await searchParams
  const today = new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10)
  const valid = (d?: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d! : null)
  const from = valid(sp.from) || `${today.slice(0, 8)}01`
  const to = valid(sp.to) || today
  const range = { gte: new Date(`${from}T00:00:00+06:00`), lte: new Date(`${to}T23:59:59+06:00`) }

  const [orders, expenses] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: range, status: { in: ["DELIVERED", "PARTIALLY_DELIVERED"] } },
      include: { items: true, delivery: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.expense.findMany({ where: { date: range } }),
  ])
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: [...new Set(orders.flatMap((o) => o.items.map((i) => i.variantId)))] } },
    select: { id: true, costPrice: true, sku: true, product: { select: { name: true } } },
  })
  const cost = new Map(variants.map((v) => [v.id, Number(v.costPrice)]))
  const ads = expenses.filter((e) => AD.test(e.category)).reduce((s, e) => s + Number(e.amount), 0)
  const other = expenses.reduce((s, e) => s + Number(e.amount), 0) - ads
  const adShare = orders.length ? ads / orders.length : 0

  const rows = orders.map((o) => {
    const revenue = o.partialItemsConfirmed ? Number(o.partialCollectedAmount || 0) : Number(o.total)
    const goods = o.items.reduce((s, i) => s + (cost.get(i.variantId) || 0) * heldQty(i), 0)
    const courier = Number(o.delivery?.charge || 0)
    const unknown = o.items.some((i) => heldQty(i) > 0 && !cost.get(i.variantId))
    return { o, revenue, goods, courier, unknown, profit: revenue - goods - courier - adShare }
  })
  const sum = (k: "revenue" | "goods" | "courier") => rows.reduce((s, r) => s + r[k], 0)
  const net = sum("revenue") - sum("goods") - sum("courier") - ads - other
  const missing = variants.filter((v) => !Number(v.costPrice))
  const PAGE_SIZE = pageSize((sp as { size?: string }).size)
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1))

  return (
    <div>
      <PageHeader title="Profit per order" description="Delivered orders only. Ad spend is shared equally between them." />
      <p className="text-sm text-muted-foreground">Ad spend comes from <Link className="underline" href="/admin/expenses">Expenses</Link> in ad or marketing categories.</p>
      <form className="flex flex-wrap items-center gap-2 text-sm">
        <input type="date" name="from" defaultValue={from} aria-label="From" className="h-10 rounded-xl border border-input bg-card px-2" />
        <input type="date" name="to" defaultValue={to} aria-label="To" className="h-10 rounded-xl border border-input bg-card px-2" />
        <Button type="submit">Show</Button>
      </form>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[["Sales", sum("revenue")], ["Cost of goods", sum("goods")], ["Courier fees", sum("courier")], ["Ads + other expenses", ads + other], ["Net profit", net]].map(([label, value]) => (
          <div key={label} className={box}><p className="text-muted-foreground">{label}</p><p className="text-xl font-bold">{money(Number(value))}</p></div>
        ))}
      </div>
      {missing.length > 0 && (
        <details className={box} open>
          <summary className="cursor-pointer font-semibold text-warning">{missing.length} sold item(s) have no cost price, so profit looks higher than it is</summary>
          <div className="mt-2">
            {missing.slice(0, 40).map((v) => <CostInput key={v.id} variantId={v.id} label={`${v.product.name} (${v.sku})`} />)}
          </div>
        </details>
      )}
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="admin-table-cards w-full text-sm">
          <thead><tr className="border-b border-border text-left text-xs text-muted-foreground">{["Order", "Sales", "Goods", "Courier", "Ads", "Profit"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">
            {rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((r) => (
              <tr key={r.o.id}>
                <td className="p-2"><Link className="underline" href={`/admin/orders/${r.o.id}`}>{r.o.orderNumber}</Link>{r.unknown && <span className="ml-1 text-warning">(cost missing)</span>}</td>
                <td data-label="Sales" className="p-2">{money(r.revenue)}</td>
                <td data-label="Goods" className="p-2">{money(r.goods)}</td>
                <td data-label="Courier" className="p-2">{money(r.courier)}</td>
                <td data-label="Ads" className="p-2">{money(adShare)}</td>
                <td data-label="Profit" className={`p-2 font-semibold ${r.profit < 0 ? "text-danger" : ""}`}>{money(r.profit)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No delivered orders in these dates.</td></tr>}
          </tbody>
        </table>
        <AdminPagination page={page} totalPages={pages} basePath="/admin/profit" />
      </div>
    </div>
  )
}
