"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

const box = "rounded-2xl border border-slate-200 bg-white p-4 text-sm"
const LABEL: Record<string, string> = { ready: "Paid by courier, not marked yet", done: "Recorded", mismatch: "Amount differs", unknown: "No matching order" }

export default function CodPage() {
  const [data, setData] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    fetch("/api/admin/cod").then((r) => r.json()).then(setData).catch(() => setData({ error: "Could not load" }))
  }, [])
  useEffect(load, [load])

  if (!data) return <p className="text-sm text-slate-500">Reading Steadfast payouts…</p>
  if (data.error) return <p className="text-sm text-rose-700">{data.error}</p>
  const ready = data.rows.filter((r: any) => r.state === "ready")
  const owed = data.waiting.reduce((s: number, w: any) => s + w.amount, 0)

  const mark = async () => {
    if (!confirm(`Mark ${ready.length} order(s) as paid?`)) return
    setBusy(true)
    const res = await fetch("/api/admin/cod", { method: "POST", body: JSON.stringify({ ids: ready.map((r: any) => r.orderId) }) })
    const out = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return toast.error(out.error || "Failed")
    toast.success(`${out.updated} marked paid`)
    load()
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">COD reconciliation</h1>
        <p className="text-sm text-slate-500">Compared with the last {data.payouts} Steadfast payout(s).</p>
      </div>
      <div className={box}>
        <p className="font-bold">Delivered, not in a payout yet: ৳{owed.toLocaleString()} <span className="font-normal text-slate-500">before courier fees</span></p>
        {data.waiting.map((w: any) => (
          <p key={w.id}><Link className="underline" href={`/admin/orders/${w.id}`}>{w.orderNumber}</Link> · {w.name} · ৳{w.amount}</p>
        ))}
        {!data.waiting.length && <p className="text-slate-500">Nothing waiting.</p>}
      </div>
      <div className={box}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="font-bold">Parcels in payouts</p>
          <button disabled={busy || !ready.length} className="h-9 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white disabled:opacity-40" onClick={mark}>Mark {ready.length} as paid</button>
        </div>
        {!data.rows.length && <p className="text-slate-500">No parcels in payouts yet.</p>}
        {data.rows.map((r: any) => (
          <p key={`${r.paymentId}-${r.consignmentId}`} className={`flex justify-between gap-2 border-t border-slate-100 py-1 ${r.state === "mismatch" ? "text-rose-700" : ""}`}>
            <span>{r.orderId ? <Link className="underline" href={`/admin/orders/${r.orderId}`}>{r.orderNumber}</Link> : r.orderNumber} · payout #{r.paymentId}</span>
            <span>৳{r.amount}{r.state === "mismatch" && ` (expected ৳${r.expected})`} · {LABEL[r.state]}</span>
          </p>
        ))}
      </div>
    </div>
  )
}
