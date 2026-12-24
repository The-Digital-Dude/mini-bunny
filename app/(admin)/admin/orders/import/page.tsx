"use client"

import { statusLabel } from "@/components/admin/ui/StatusBadge"
import { useState } from "react"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { Button } from "@/components/admin/ui/Button"
import { controlClass } from "@/components/admin/ui/Field"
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
      <PageHeader title="Import orders" description="Copy the rows in Excel or Google Sheets and paste them here. Columns: SL, Name, Phone, Address, Product codes, Quantity, Price, Price with courier, notes." backHref="/admin/orders" />
      <textarea className={`${controlClass} h-48 font-mono`} placeholder="Paste rows here" aria-label="Order rows" value={text} onChange={(e) => { setText(e.target.value); setPreview(null) }} />
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2">CSV file <input type="file" accept=".csv,.tsv,.txt" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setText(await f.text()); setPreview(null) } }} /></label>
        <label className="flex items-center gap-2">Order date <input type="date" className="h-9 rounded-lg border border-border px-2" value={date} onChange={(e) => { setDate(e.target.value); setPreview(null) }} /></label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={reduceStock} onChange={(e) => setReduceStock(e.target.checked)} />Take these items out of stock</label>
        <Button disabled={busy || !text.trim()} onClick={() => send()}>Preview</Button>
      </div>

      {preview && (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="admin-table-cards w-full text-left text-xs">
              <thead><tr className="border-b border-border text-muted-foreground">{["", "Row", "Customer", "Items", "Total", "Status", "Check"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">
                {preview.map((r) => (
                  <tr key={r.line} className={r.problems.length ? "bg-danger-soft" : r.duplicate ? "bg-warning-soft" : ""}>
                    <td className="p-2"><input type="checkbox" aria-label={`Import row ${r.line}`} disabled={!!r.problems.length} checked={picked.has(r.line)} onChange={() => { const next = new Set(picked); next.has(r.line) ? next.delete(r.line) : next.add(r.line); setPicked(next) }} /></td>
                    <td data-label="Row" className="p-2">{r.sl || r.line}</td>
                    <td data-label="Customer" className="p-2">{r.name}<br /><span className="text-muted-foreground">{r.phone || "no phone"}</span></td>
                    <td data-label="Items" className="p-2">{r.items}{r.note && <span className="block text-muted-foreground">{r.note}</span>}</td>
                    <td data-label="Total" className="p-2">{r.total === null ? "—" : `৳${r.total}`}</td>
                    <td data-label="Status" className="p-2">{r.status && statusLabel(r.status)}</td>
                    <td data-label="Check" className="p-2">{[...r.problems, r.duplicate].filter(Boolean).join("; ") || "OK"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button loading={busy} disabled={!picked.size} onClick={() => send([...picked])}>
            {busy ? "Importing…" : `Import ${picked.size} order(s)`}
          </Button>
        </>
      )}
    </div>
  )
}
