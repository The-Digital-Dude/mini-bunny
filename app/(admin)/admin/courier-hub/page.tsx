"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { Button } from "@/components/admin/ui/Button"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { controlClass } from "@/components/admin/ui/Field"
import { statusLabel } from "@/components/admin/ui/StatusBadge"

const box = "rounded-2xl border border-border bg-card p-4 text-sm space-y-2"
const day = (v: any) => (v ? new Date(v).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" }) : "")

export default function CourierHubPage() {
  const [data, setData] = useState<any>(null)
  const [open, setOpen] = useState<{ id: string; parcels: any[] | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [pickup, setPickup] = useState({ address: "", phone: "", note: "" })
  const [ret, setRet] = useState({ consignmentId: "", reason: "" })
  const pg = usePagination<any>(data?.payouts ?? [], 20)
  const rp = usePagination<any>(data?.returns ?? [], 20)

  const load = useCallback(() => {
    fetch("/api/admin/courier-hub").then((r) => r.json()).then(setData).catch(() => setData({ problem: "Could not load", payouts: [], returns: [] }))
  }, [])
  useEffect(load, [load])

  const post = async (body: object, done: string) => {
    setBusy(true)
    const res = await fetch("/api/admin/courier-hub", { method: "POST", body: JSON.stringify(body) }).catch(() => null)
    const out = await res?.json().catch(() => ({}))
    setBusy(false)
    if (!res?.ok) return toast.error(out?.error || "Failed")
    toast.success(done)
    load()
  }
  const show = async (id: string) => {
    if (open?.id === id) return setOpen(null)
    setOpen({ id, parcels: null })
    const out = await fetch(`/api/admin/courier-hub?payment=${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .catch(() => {
        toast.error("Could not load this payout")
        return {}
      })
    setOpen({ id, parcels: out.parcels || [] })
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="Steadfast" description="Balance, pickups, payouts and returns with Steadfast (Packzy)." />
      {!data && <p className="text-sm text-muted-foreground">Loading…</p>}
      {data?.problem && <p className="text-sm text-danger">{data.problem}</p>}
      {data && (
        <>
          <div className={box}>
            <p className="text-muted-foreground">Balance Steadfast is holding</p>
            <p className="text-2xl font-bold">{data.balance == null ? "—" : `৳${Number(data.balance).toLocaleString()}`}</p>
          </div>

          <form className={box} onSubmit={async (e) => { e.preventDefault(); if (await confirmDialog({ title: "Ask Steadfast to send a rider?", description: `Pickup from: ${pickup.address}`, confirmLabel: "Request pickup" })) post({ action: "pickup", ...pickup }, "Pickup requested") }}>
            <p className="font-bold">Request a pickup</p>
            <input className={controlClass} placeholder="Pickup address" aria-label="Pickup address" required value={pickup.address} onChange={(e) => setPickup({ ...pickup, address: e.target.value })} />
            <input className={controlClass} placeholder="Contact phone" aria-label="Contact phone" value={pickup.phone} onChange={(e) => setPickup({ ...pickup, phone: e.target.value })} />
            <input className={controlClass} placeholder="Note (optional)" aria-label="Note" value={pickup.note} onChange={(e) => setPickup({ ...pickup, note: e.target.value })} />
            <Button type="submit" size="sm" loading={busy}>Request pickup</Button>
          </form>

          <div className={box}>
            <p className="font-bold">Payouts</p>
            {!data.payouts?.length && <p className="text-muted-foreground">No payouts found.</p>}
            {pg.pageItems.map((p: any) => {
              const id = String(p.payment_id ?? p.id)
              return (
                <div key={id} className="border-t border-border pt-2">
                  <button type="button" aria-expanded={open?.id === id} className="flex min-h-10 w-full justify-between gap-2 text-left" onClick={() => show(id)}>
                    <span className="font-semibold underline">#{id}</span>
                    <span>{day(p.created_at || p.date)} {p.status && statusLabel(p.status)} · ৳{Number(p.total ?? p.amount ?? 0).toLocaleString()}</span>
                  </button>
                  {open?.id === id && (
                    <div className="pl-3 pt-1 text-xs text-muted-foreground">
                      {open.parcels === null ? "Loading…" : open.parcels.map((c: any) => <p key={c.consignment_id}>{c.invoice || c.consignment_id} · {c.status} · ৳{c.cod_amount}</p>)}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <form className={box} onSubmit={async (e) => { e.preventDefault(); if (await confirmDialog({ title: "Ask Steadfast to return this parcel?", description: `Consignment ${ret.consignmentId}`, confirmLabel: "Request return" })) post({ action: "return", ...ret }, "Return requested") }}>
            <p className="font-bold">Returns</p>
            <input className={controlClass} placeholder="Consignment ID" aria-label="Consignment ID" required value={ret.consignmentId} onChange={(e) => setRet({ ...ret, consignmentId: e.target.value })} />
            <input className={controlClass} placeholder="Reason" aria-label="Reason" value={ret.reason} onChange={(e) => setRet({ ...ret, reason: e.target.value })} />
            <Button type="submit" size="sm" loading={busy}>Request return</Button>
            {rp.pageItems.map((r: any) => (
              <p key={r.id} className="border-t border-border pt-2">{r.consignment_id || r.invoice} · {r.status} · {r.reason} {day(r.created_at)}</p>
            ))}
          </form>
        </>
      )}
      <Pager {...pg} onPage={pg.setPage} />
      <Pager {...rp} onPage={rp.setPage} />
    </div>
  )
}
