import Link from "next/link"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import AdminPagination from "@/components/admin/AdminPagination"

export const dynamic = "force-dynamic"

const PAGE_SIZE = 30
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
  const lookback = LOOKBACKS.includes(Number(sp.lookback)) ? Number(sp.lookback) : 30
  const cover = COVERS.includes(Number(sp.cover)) ? Number(sp.cover) : 30
  const page = Math.max(1, parseInt(sp.page || "1") || 1)
  const since = new Date(Date.now() - lookback * 86400000)

  const [sold, variants] = await Promise.all([
    prisma.orderItem.groupBy({
      by: ["variantId"],
      where: { order: { createdAt: { gte: since }, status: { notIn: ["CANCELLED", "RETURNED"] } } },
      _sum: { quantity: true },
    }),
    prisma.productVariant.findMany({
      where: { product: { isActive: true } },
      select: {
        id: true, sku: true, size: true, color: true, stock: true, costPrice: true, productId: true,
        product: { select: { name: true } },
      },
    }),
  ])
  const soldBy = new Map(sold.map((s) => [s.variantId as string, s._sum?.quantity || 0]))

  const rows = variants
    .map((v) => {
      const units = soldBy.get(v.id) || 0
      const perDay = units / lookback
      const daysLeft = perDay > 0 ? v.stock / perDay : null
      const suggested = perDay > 0 ? Math.max(0, Math.ceil(perDay * cover) - v.stock) : 0
      const cost = Number(v.costPrice || 0)
      return { v, units, perDay, daysLeft, suggested, cost, estCost: suggested * cost }
    })
    // only items that sold and need more stock, or that are sold out
    .filter((r) => r.suggested > 0)
    .sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity))

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const totalUnits = rows.reduce((s, r) => s + r.suggested, 0)
  const totalCost = rows.reduce((s, r) => s + r.estCost, 0)
  const outOfStock = rows.filter((r) => r.v.stock === 0).length
  const money = (n: number) => `৳${Math.round(n).toLocaleString()}`
  const href = (o: Record<string, number>) => `/admin/reorder?${new URLSearchParams({ lookback: String(lookback), cover: String(cover), ...Object.fromEntries(Object.entries(o).map(([k, x]) => [k, String(x)])) })}`
  const chip = (active: boolean) => `rounded-full border px-3 py-1.5 text-xs font-semibold ${active ? "bg-[#0D4478] text-white" : "bg-white"}`

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Reorder suggestions</h1>
          <p className="text-sm text-muted-foreground">
            Based on units sold in the last {lookback} days, how many to order to cover the next {cover} days.
          </p>
        </div>
        <Link href="/admin/purchase-orders/new" className="rounded-lg bg-[#0D4478] text-white text-sm font-semibold px-4 py-2">New purchase order</Link>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
        <div className="flex items-center gap-1.5"><span className="text-muted-foreground">Sales window:</span>
          {LOOKBACKS.map((d) => <Link key={d} href={href({ lookback: d })} className={chip(d === lookback)}>{d} days</Link>)}
        </div>
        <div className="flex items-center gap-1.5"><span className="text-muted-foreground">Cover stock for:</span>
          {COVERS.map((d) => <Link key={d} href={href({ cover: d })} className={chip(d === cover)}>{d} days</Link>)}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">Items to reorder</p><p className="text-2xl font-extrabold">{rows.length}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">Already sold out</p><p className="text-2xl font-extrabold text-red-600">{outOfStock}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">Units to order</p><p className="text-2xl font-extrabold">{totalUnits.toLocaleString()}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-muted-foreground">Estimated cost</p><p className="text-2xl font-extrabold">{money(totalCost)}</p></div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-muted-foreground">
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
                <td className="p-3 font-mono text-xs">{v.sku || "—"}</td>
                <td className={`p-3 text-right font-semibold ${v.stock === 0 ? "text-red-600" : ""}`}>{v.stock}</td>
                <td className="p-3 text-right">{units}</td>
                <td className="p-3 text-right">{daysLeft === null ? "—" : daysLeft < 1 ? "<1" : Math.round(daysLeft)}</td>
                <td className="p-3 text-right font-bold">{suggested}</td>
                <td className="p-3 text-right">{cost ? money(estCost) : <span className="text-xs text-muted-foreground">no cost price</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <AdminPagination page={page} totalPages={totalPages} basePath="/admin/reorder" />
      </div>
    </div>
  )
}
