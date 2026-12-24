"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { Button } from "@/components/admin/ui/Button"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { useMemo, useState } from "react"
import { code128Svg } from "@/lib/code128"

type Row = { id: string; sku: string; name: string; variant: string; price: number; stock: number }

export default function LabelsClient({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("")
  const [qty, setQty] = useState<Record<string, number>>({})
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return rows.filter((r) => !s || r.sku.toLowerCase().includes(s) || r.name.toLowerCase().includes(s)).slice(0, 200)
  }, [rows, q])
  const labels = rows.flatMap((r) => Array.from({ length: qty[r.id] || 0 }, () => r))

  const pg = usePagination(filtered, 20)

  return (
    <div className="space-y-4">
      <style>{`@media print { body * { visibility: hidden } #label-sheet, #label-sheet * { visibility: visible } #label-sheet { position: absolute; left: 0; top: 0 } }`}</style>
      <PageHeader
        className="print:hidden"
        title="Product barcodes"
        description="Each label carries the product code (SKU); scan it in New sale to add the item. Set how many labels you want, then print."
        actions={<Button onClick={() => window.print()} disabled={!labels.length}>Print {labels.length} label{labels.length === 1 ? "" : "s"}</Button>}
      />

      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by code or name" aria-label="Search by code or name" className="h-10 w-full max-w-md rounded-lg border px-3 text-sm print:hidden" />

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-bunny-soft print:hidden">
        <table className="admin-table-cards w-full md:min-w-[560px] text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground"><tr><th className="p-2">Code</th><th className="p-2">Product</th><th className="p-2 text-right">Price</th><th className="p-2 text-right">Stock</th><th className="p-2 text-right">Labels</th></tr></thead>
          <tbody>
            {pg.pageItems.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-2 font-mono text-xs">{r.sku}</td>
                <td data-label="Product" className="p-2">{r.name}{r.variant ? <span className="text-muted-foreground"> · {r.variant}</span> : null}</td>
                <td data-label="Price" className="p-2 text-right">৳{r.price.toLocaleString()}</td>
                <td data-label="Stock" className="p-2 text-right">{r.stock}</td>
                <td data-label="Labels" className="p-2 text-right">
                  <input type="number" aria-label="Number of labels" min={0} max={200} value={qty[r.id] ?? ""} placeholder="0" onChange={(e) => setQty({ ...qty, [r.id]: Math.max(0, Math.min(200, Number(e.target.value) || 0)) })} className="h-8 w-16 rounded border px-2 text-right" />
                  {r.stock > 0 && <button onClick={() => setQty({ ...qty, [r.id]: r.stock })} className="ml-2 text-xs underline">= stock</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div id="label-sheet" className="flex flex-wrap gap-1 print:gap-0">
        {labels.map((r, i) => {
          const bc = code128Svg(r.sku, 36)
          return (
            <div key={i} className="flex w-[50mm] flex-col items-center justify-center border border-dashed border-border p-1 text-center leading-tight print:border-border" style={{ height: "30mm", breakInside: "avoid" }}>
              <p className="max-w-full truncate text-xs font-semibold">{r.name}</p>
              {bc ? (
                <svg viewBox={`0 0 ${bc.width} ${bc.height}`} preserveAspectRatio="none" className="h-[11mm] w-[44mm]"><path d={bc.d} fill="#000" /></svg>
              ) : <div className="h-[11mm]" />}
              <p className="font-mono text-xs">{r.sku}</p>
              <p className="text-xs font-extrabold">৳{r.price.toLocaleString()}</p>
            </div>
          )
        })}
      </div>
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
