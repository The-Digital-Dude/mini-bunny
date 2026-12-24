"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

type Result = { order: string; ok: boolean; message: string }

/** For parcels booked on the courier's own website or app instead of from here. */
export default function LinkParcels() {
  const router = useRouter()
  const [text, setText] = useState("")
  const [courier, setCourier] = useState("STEADFAST")
  const [results, setResults] = useState<Result[]>([])
  const [busy, setBusy] = useState(false)

  async function send(body: object): Promise<{ results: Result[]; nextSkip: number | null } | null> {
    const res = await fetch("/api/admin/orders/link-parcel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data) { toast.error(data?.error || "Could not check with the courier"); return null }
    return data
  }

  async function run(job: () => Promise<void>) {
    setBusy(true)
    setResults([])
    try { await job() } catch { toast.error("Could not reach the server") }
    setBusy(false)
    router.refresh()
  }

  const linkTyped = () => run(async () => {
    const rows = text.split("\n").map((l) => l.trim().split(/[\s,;]+/)).filter((p) => p[0]).map(([order, code]) => ({ order, code, courier }))
    for (let i = 0; i < rows.length; i += 40) {
      const data = await send({ rows: rows.slice(i, i + 40) })
      if (!data) return
      setResults((r) => [...r, ...data.results])
    }
  })

  const findAll = () => run(async () => {
    let skip: number | null = 0
    while (skip !== null) {
      const data: { results: Result[]; nextSkip: number | null } | null = await send({ find: true, skip })
      if (!data) return
      setResults((r) => [...r, ...data.results])
      skip = data.nextSkip
    }
  })

  const linked = results.filter((r) => r.ok)
  return (
    <details className="rounded-2xl border border-border bg-card p-4 shadow-bunny-soft">
      <summary className="min-h-10 cursor-pointer font-bold">Sync parcels booked outside the site</summary>
      <div className="mt-3 space-y-3">
        <p className="text-sm text-muted-foreground">One parcel per line: order number, then the consignment ID or tracking code. For Steadfast the code can be left out if you typed the order number as the invoice. Customers are not messaged.</p>
        <select aria-label="Courier" value={courier} onChange={(e) => setCourier(e.target.value)} className="min-h-10 rounded-xl border border-border bg-card px-3 text-sm">
          <option value="STEADFAST">Steadfast</option>
          <option value="CARRYBEE">Carrybee</option>
        </select>
        <textarea aria-label="Parcels to link" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={"ORD-1001 123456789\nORD-1002"} className="w-full rounded-xl border border-border bg-card p-3 font-mono text-sm" />
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !text.trim()} onClick={linkTyped}>Link these</Button>
          <Button variant="outline" disabled={busy} onClick={findAll}>Find Steadfast parcels by order number</Button>
        </div>
        {(busy || results.length > 0) && <p className="text-sm font-semibold">{busy ? "Checking… " : ""}{linked.length} linked of {results.length} checked</p>}
        <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
          {[...linked, ...results.filter((r) => !r.ok)].map((r, i) => <li key={i} className={r.ok ? "text-success" : "text-muted-foreground"}>{r.order}: {r.message}</li>)}
        </ul>
      </div>
    </details>
  )
}
