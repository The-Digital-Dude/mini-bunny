"use client"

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

  return (
    <div className="space-y-4">
      <style>{`@media print { body * { visibility: hidden } #label-sheet, #label-sheet * { visibility: visible } #label-sheet { position: absolute; left: 0; top: 0 } }`}</style>
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Barcode labels</h1>
          <p className="text-sm text-muted-foreground">Each label encodes the variant code (SKU). Scan it in POS to add the item. Set how many labels you want per item, then print.</p>
        </div>
        <button onClick={() => window.print()} disabled={!labels.length} className="rounded-lg bg-[#0D4478] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
          Print {labels.length} label{labels.length === 1 ? "" : "s"}
        </button>
      </div>

      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by code or name" className="h-10 w-full max-w-md rounded-lg border px-3 text-sm print:hidden" />

      <div className="overflow-x-auto rounded-xl border bg-white print:hidden">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-muted-foreground"><tr><th className="p-2">Code</th><th className="p-2">Product</th><th className="p-2 text-right">Price</th><th className="p-2 text-right">Stock</th><th className="p-2 text-right">Labels</th></tr></thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-2 font-mono text-xs">{r.sku}</td>
                <td className="p-2">{r.name}{r.variant ? <span className="text-muted-foreground"> · {r.variant}</span> : null}</td>
                <td className="p-2 text-right">৳{r.price.toLocaleString()}</td>
                <td className="p-2 text-right">{r.stock}</td>
                <td className="p-2 text-right">
                  <input type="number" min={0} max={200} value={qty[r.id] ?? ""} placeholder="0" onChange={(e) => setQty({ ...qty, [r.id]: Math.max(0, Math.min(200, Number(e.target.value) || 0)) })} className="h-8 w-16 rounded border px-2 text-right" />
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
            <div key={i} className="flex w-[50mm] flex-col items-center justify-center border border-dashed border-slate-300 p-1 text-center leading-tight print:border-slate-200" style={{ height: "30mm", breakInside: "avoid" }}>
              <p className="max-w-full truncate text-[9px] font-semibold">{r.name}</p>
              {bc ? (
                <svg viewBox={`0 0 ${bc.width} ${bc.height}`} preserveAspectRatio="none" className="h-[11mm] w-[44mm]"><path d={bc.d} fill="#000" /></svg>
              ) : <div className="h-[11mm]" />}
              <p className="font-mono text-[9px]">{r.sku}</p>
              <p className="text-[11px] font-extrabold">৳{r.price.toLocaleString()}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
