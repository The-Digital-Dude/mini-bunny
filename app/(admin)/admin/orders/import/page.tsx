"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

export default function ImportOrdersPage() {
  const [text, setText] = useState("")
  const [date, setDate] = useState(() => new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10))
  const [reduceStock, setReduceStock] = useState(false)
  const [preview, setPreview] = useState<any[] | null>(null)
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)

  const send = async (lines?: number[]) => {
    setBusy(true)
    try {
      const res = await fetch("/api/admin/orders/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, date, lines, reduceStock }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      if (data.preview) {
        setPreview(data.preview)
        setPicked(new Set(data.preview.filter((r: any) => !r.problems.length && !r.duplicate).map((r: any) => r.line)))
      } else {
        toast.success(`${data.created} order(s) imported`)
        if (data.failed.length) toast.error(data.failed.slice(0, 4).join(" | "), { duration: 20000 })
        setPreview(null)
        setText("")
      }
    } catch (e: any) {
      toast.error(e.message || "Import failed")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Import orders from a sheet</h1>
        <p className="text-sm text-slate-500">Copy the rows in Excel or Google Sheets and paste them here. Columns: SL, Name, Phone, Address, Product codes, Quantity, Price, Price with courier, notes. <Link className="underline" href="/admin/orders">Back to orders</Link></p>
      </div>
      <textarea className="h-48 w-full rounded-2xl border border-slate-200 p-3 font-mono text-xs" placeholder="Paste rows here" aria-label="Order rows" value={text} onChange={(e) => { setText(e.target.value); setPreview(null) }} />
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2">CSV file <input type="file" accept=".csv,.tsv,.txt" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setText(await f.text()); setPreview(null) } }} /></label>
        <label className="flex items-center gap-2">Order date <input type="date" className="h-9 rounded-lg border border-slate-200 px-2" value={date} onChange={(e) => { setDate(e.target.value); setPreview(null) }} /></label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={reduceStock} onChange={(e) => setReduceStock(e.target.checked)} />Take these items out of stock</label>
        <button disabled={busy || !text.trim()} className="h-9 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white disabled:opacity-40" onClick={() => send()}>Preview</button>
      </div>

      {preview && (
        <>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead><tr className="border-b border-slate-100 text-slate-500">{["", "Row", "Customer", "Items", "Total", "Status", "Check"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {preview.map((r) => (
                  <tr key={r.line} className={r.problems.length ? "bg-rose-50" : r.duplicate ? "bg-amber-50" : ""}>
                    <td className="p-2"><input type="checkbox" aria-label={`Import row ${r.line}`} disabled={!!r.problems.length} checked={picked.has(r.line)} onChange={() => { const next = new Set(picked); next.has(r.line) ? next.delete(r.line) : next.add(r.line); setPicked(next) }} /></td>
                    <td className="p-2">{r.sl || r.line}</td>
                    <td className="p-2">{r.name}<br /><span className="text-slate-500">{r.phone || "no phone"}</span></td>
                    <td className="p-2">{r.items}{r.note && <span className="block text-slate-500">{r.note}</span>}</td>
                    <td className="p-2">{r.total === null ? "—" : `৳${r.total}`}</td>
                    <td className="p-2">{r.status}</td>
                    <td className="p-2">{[...r.problems, r.duplicate].filter(Boolean).join("; ") || "OK"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button disabled={busy || !picked.size} className="h-10 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white disabled:opacity-40" onClick={() => send([...picked])}>
            {busy ? "Importing…" : `Import ${picked.size} order(s)`}
          </button>
        </>
      )}
    </div>
  )
}
