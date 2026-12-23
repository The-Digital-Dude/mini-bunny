"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

const box = "rounded-2xl border border-slate-200 bg-white p-4 text-sm space-y-2"
const input = "h-9 w-full rounded-lg border border-slate-200 px-3 text-sm"
const button = "h-9 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white disabled:opacity-40"
const day = (v: any) => (v ? new Date(v).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" }) : "")

export default function CourierHubPage() {
  const [data, setData] = useState<any>(null)
  const [open, setOpen] = useState<{ id: string; parcels: any[] | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [pickup, setPickup] = useState({ address: "", phone: "", note: "" })
  const [ret, setRet] = useState({ consignmentId: "", reason: "" })

  const load = useCallback(() => {
    fetch("/api/admin/courier-hub").then((r) => r.json()).then(setData).catch(() => setData({ problem: "Could not load", payouts: [], returns: [] }))
  }, [])
  useEffect(load, [load])

  const post = async (body: object, done: string) => {
    setBusy(true)
    const res = await fetch("/api/admin/courier-hub", { method: "POST", body: JSON.stringify(body) })
    const out = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return toast.error(out.error || "Failed")
    toast.success(done)
    load()
  }
  const show = async (id: string) => {
    if (open?.id === id) return setOpen(null)
    setOpen({ id, parcels: null })
    const out = await fetch(`/api/admin/courier-hub?payment=${encodeURIComponent(id)}`).then((r) => r.json())
    setOpen({ id, parcels: out.parcels || [] })
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-2xl font-bold">Steadfast (Packzy) hub</h1>
      {!data && <p className="text-sm text-slate-500">Loading…</p>}
      {data?.problem && <p className="text-sm text-rose-700">{data.problem}</p>}
      {data && (
        <>
          <div className={box}>
            <p className="text-slate-500">Balance Steadfast is holding</p>
            <p className="text-2xl font-bold">{data.balance == null ? "—" : `৳${Number(data.balance).toLocaleString()}`}</p>
          </div>

          <form className={box} onSubmit={(e) => { e.preventDefault(); if (confirm("Ask Steadfast to send a rider for pickup?")) post({ action: "pickup", ...pickup }, "Pickup requested") }}>
            <p className="font-bold">Request a pickup</p>
            <input className={input} placeholder="Pickup address" aria-label="Pickup address" required value={pickup.address} onChange={(e) => setPickup({ ...pickup, address: e.target.value })} />
            <input className={input} placeholder="Contact phone" aria-label="Contact phone" value={pickup.phone} onChange={(e) => setPickup({ ...pickup, phone: e.target.value })} />
            <input className={input} placeholder="Note (optional)" aria-label="Note" value={pickup.note} onChange={(e) => setPickup({ ...pickup, note: e.target.value })} />
            <button disabled={busy} className={button}>Request pickup</button>
          </form>

          <div className={box}>
            <p className="font-bold">Payouts</p>
            {!data.payouts?.length && <p className="text-slate-500">No payouts found.</p>}
            {data.payouts?.map((p: any) => {
              const id = String(p.payment_id ?? p.id)
              return (
                <div key={id} className="border-t border-slate-100 pt-2">
                  <button type="button" className="flex w-full justify-between text-left" onClick={() => show(id)}>
                    <span className="font-semibold underline">#{id}</span>
                    <span>{day(p.created_at || p.date)} {p.status} · ৳{Number(p.total ?? p.amount ?? 0).toLocaleString()}</span>
                  </button>
                  {open?.id === id && (
                    <div className="pl-3 pt-1 text-xs text-slate-600">
                      {open.parcels === null ? "Loading…" : open.parcels.map((c: any) => <p key={c.consignment_id}>{c.invoice || c.consignment_id} · {c.status} · ৳{c.cod_amount}</p>)}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <form className={box} onSubmit={(e) => { e.preventDefault(); if (confirm("Ask Steadfast to return this parcel?")) post({ action: "return", ...ret }, "Return requested") }}>
            <p className="font-bold">Returns</p>
            <input className={input} placeholder="Consignment ID" aria-label="Consignment ID" required value={ret.consignmentId} onChange={(e) => setRet({ ...ret, consignmentId: e.target.value })} />
            <input className={input} placeholder="Reason" aria-label="Reason" value={ret.reason} onChange={(e) => setRet({ ...ret, reason: e.target.value })} />
            <button disabled={busy} className={button}>Request return</button>
            {data.returns?.map((r: any) => (
              <p key={r.id} className="border-t border-slate-100 pt-2">{r.consignment_id || r.invoice} · {r.status} · {r.reason} {day(r.created_at)}</p>
            ))}
          </form>
        </>
      )}
    </div>
  )
}
