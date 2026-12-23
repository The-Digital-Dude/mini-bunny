"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

const box = "rounded-2xl border border-slate-200 bg-white p-4 text-sm"
const button = "h-8 rounded-lg border border-slate-200 px-3 text-xs font-semibold disabled:opacity-40"

export default function CarrybeeHubPage() {
  const [data, setData] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    fetch("/api/admin/carrybee-hub").then((r) => r.json()).then(setData).catch(() => setData({ error: "Could not load" }))
  }, [])
  useEffect(load, [load])

  if (!data) return <p className="text-sm text-slate-500">Reading Carrybee parcels…</p>
  if (data.error) return <p className="text-sm text-rose-700">{data.error}</p>

  const send = async (body: object, done: string) => {
    setBusy(true)
    const res = await fetch("/api/admin/carrybee-hub", { method: "POST", body: JSON.stringify(body) })
    const out = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return toast.error(out.error || "Failed")
    toast.success(done)
    load()
  }
  const sum = (key: string) => data.parcels.reduce((s: number, p: any) => s + (Number(p.details?.[key]) || 0), 0)

  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Carrybee hub</h1>
        <p className="text-sm text-slate-500">Your latest 40 Carrybee parcels. Carrybee does not share a balance or payout list, so check those in its merchant panel.</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[["To collect", sum("collectable_amount")], ["Collected", sum("collected_amount")], ["Delivery fees", sum("delivery_fee")]].map(([label, value]) => (
          <div key={label} className={box}><p className="text-slate-500">{label}</p><p className="text-xl font-bold">৳{Number(value).toLocaleString()}</p></div>
        ))}
      </div>
      <div className={box}>
        <p className="font-bold">Pickup stores</p>
        {data.stores.map((s: any) => <p key={s.id}>{s.name} <span className="text-slate-500">ID {s.id}</span></p>)}
        {!data.stores.length && <p className="text-slate-500">No stores found.</p>}
      </div>
      <div className={`${box} divide-y divide-slate-100`}>
        {!data.parcels.length && <p className="text-slate-500">No Carrybee parcels booked yet.</p>}
        {data.parcels.map((p: any) => {
          const d = p.details
          const status = String(d?.transfer_status || "")
          return (
            <div key={p.consignmentId} className="space-y-1 py-2">
              <p><Link className="font-semibold underline" href={`/admin/orders/${p.order.id}`}>{p.order.orderNumber}</Link> · {p.order.shippingName} · {p.consignmentId}</p>
              <p className="text-slate-500">
                {d ? `${status} · collect ৳${d.collectable_amount ?? 0} · collected ৳${d.collected_amount ?? 0} · payment ${d.payment_status || "—"}${d.invoice_id ? ` (${d.invoice_id})` : ""}` : "Carrybee did not answer for this parcel"}
              </p>
              <div className="flex gap-2">
                <button disabled={busy} className={button} onClick={() => {
                  const reason = prompt("Why cancel this parcel with Carrybee?")
                  if (reason) send({ action: "cancel", consignmentId: p.consignmentId, reason }, "Cancellation sent")
                }}>Cancel parcel</button>
                <button disabled={busy} className={button} onClick={() => {
                  if (confirm("Ask Carrybee to collect this parcel back from the customer?")) send({ action: "return", consignmentId: p.consignmentId }, "Return pickup requested")
                }}>Request return pickup</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
