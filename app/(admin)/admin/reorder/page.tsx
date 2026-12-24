import { Button, buttonClass } from "@/components/admin/ui/Button"
import { pageSize } from "@/lib/pageSize"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import Link from "next/link"
import { reorderRows } from "@/lib/reorder"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import AdminPagination from "@/components/admin/AdminPagination"

export const dynamic = "force-dynamic"

const LOOKBACKS = [14, 30, 60, 90]
const COVERS = [14, 30, 45, 60]

export default async function ReorderPage({
  searchParams,
}: {
  searchParams: Promise<{ lookback?: string; cover?: string; page?: string }>
}) {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const sp = await searchParams
  const PAGE_SIZE = pageSize((sp as { size?: string }).size)
  const lookback = LOOKBACKS.includes(Number(sp.lookback)) ? Number(sp.lookback) : 30
  const cover = COVERS.includes(Number(sp.cover)) ? Number(sp.cover) : 30
  const page = Math.max(1, parseInt(sp.page || "1") || 1)
  const rows = await reorderRows(lookback, cover)

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const totalUnits = rows.reduce((s, r) => s + r.suggested, 0)
  const totalCost = rows.reduce((s, r) => s + r.estCost, 0)
  const outOfStock = rows.filter((r) => r.v.stock === 0).length
  const money = (n: number) => `৳${Math.round(n).toLocaleString()}`
  const href = (o: Record<string, number>) => `/admin/reorder?${new URLSearchParams({ lookback: String(lookback), cover: String(cover), ...Object.fromEntries(Object.entries(o).map(([k, x]) => [k, String(x)])) })}`
  const chip = (active: boolean) => `rounded-full border px-3 py-1.5 text-xs font-semibold ${active ? "bg-primary text-primary-foreground" : "bg-card"}`

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reorder"
        description={`Based on units sold in the last ${lookback} days, how many to order to cover the next ${cover} days.`}
        actions={<>
          <a href={`/print/restock?lookback=${lookback}&cover=${cover}`} target="_blank" rel="noreferrer" className={buttonClass("secondary")}>Print supplier list</a>
          <Button href="/admin/purchase-orders/new">New purchase order</Button>
        </>}
      />

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
        <div className="flex items-center gap-1.5"><span className="text-muted-foreground">Sales window:</span>
          {LOOKBACKS.map((d) => <Link key={d} href={href({ lookback: d })} aria-current={d === lookback ? "true" : undefined} className={chip(d === lookback)}>{d} days</Link>)}
        </div>
        <div className="flex items-center gap-1.5"><span className="text-muted-foreground">Cover stock for:</span>
          {COVERS.map((d) => <Link key={d} href={href({ cover: d })} aria-current={d === cover ? "true" : undefined} className={chip(d === cover)}>{d} days</Link>)}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Items to reorder</p><p className="text-2xl font-extrabold">{rows.length}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Already sold out</p><p className="text-2xl font-extrabold text-danger">{outOfStock}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Units to order</p><p className="text-2xl font-extrabold">{totalUnits.toLocaleString()}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Estimated cost</p><p className="text-2xl font-extrabold">{money(totalCost)}</p></div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="admin-table-cards w-full md:min-w-[760px] text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground">
            <tr>
              <th className="p-3">Product</th><th className="p-3">Code</th>
              <th className="p-3 text-right">In stock</th><th className="p-3 text-right">Sold ({lookback}d)</th>
              <th className="p-3 text-right">Days left</th><th className="p-3 text-right">Order</th><th className="p-3 text-right">Est. cost</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">Nothing needs reordering for this window. Items with no recent sales are not listed.</td></tr>}
            {pageRows.map(({ v, units, daysLeft, suggested, estCost, cost }) => (
              <tr key={v.id} className="border-t">
                <td className="p-3">
                  <Link href={`/admin/products/${v.productId}`} className="font-medium hover:underline">{v.product.name}</Link>
                  <p className="text-xs text-muted-foreground">{[v.size, v.color].filter((x) => x && x !== "Default" && x !== "One Size").join(" / ") || "Standard"}</p>
                </td>
                <td data-label="Code" className="p-3 font-mono text-xs">{v.sku || "—"}</td>
                <td data-label="In stock" className={`p-3 text-right font-semibold ${v.stock === 0 ? "text-danger" : ""}`}>{v.stock}</td>
                <td data-label="Sold" className="p-3 text-right">{units}</td>
                <td data-label="Days left" className="p-3 text-right">{daysLeft === null ? "—" : daysLeft < 1 ? "<1" : Math.round(daysLeft)}</td>
                <td data-label="Order" className="p-3 text-right font-bold">{suggested}</td>
                <td data-label="Est. cost" className="p-3 text-right">{cost ? money(estCost) : <span className="text-xs text-muted-foreground">no cost price</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <AdminPagination page={page} totalPages={totalPages} basePath="/admin/reorder" />
      </div>
    </div>
  )
}
