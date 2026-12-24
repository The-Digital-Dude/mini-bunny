"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { Button } from "@/components/admin/ui/Button"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { controlClass } from "@/components/admin/ui/Field"

const box = "rounded-2xl border border-border bg-card p-4 text-sm"
export default function CarrybeeHubPage() {
  const [data, setData] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const pg = usePagination<any>(data?.parcels ?? [], 20)
  const load = useCallback(() => {
    fetch("/api/admin/carrybee-hub").then((r) => r.json()).then(setData).catch(() => setData({ error: "Could not load" }))
  }, [])
  useEffect(load, [load])

  if (!data) return <p className="text-sm text-muted-foreground">Reading Carrybee parcels…</p>
  if (data.error) return <p className="text-sm text-danger">{data.error}</p>

  const send = async (body: object, done: string) => {
    setBusy(true)
    const res = await fetch("/api/admin/carrybee-hub", { method: "POST", body: JSON.stringify(body) }).catch(() => null)
    const out = await res?.json().catch(() => ({}))
    setBusy(false)
    if (!res?.ok) return toast.error(out?.error || "Failed")
    toast.success(done)
    load()
  }
  const sum = (key: string) => data.parcels.reduce((s: number, p: any) => s + (Number(p.details?.[key]) || 0), 0)

  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="Carrybee" description="Your latest 40 Carrybee parcels. Carrybee does not share a balance or payout list, so check those in its merchant panel." />
      <div className="grid gap-3 sm:grid-cols-3">
        {[["To collect", sum("collectable_amount")], ["Collected", sum("collected_amount")], ["Delivery fees", sum("delivery_fee")]].map(([label, value]) => (
          <div key={label} className={box}><p className="text-muted-foreground">{label}</p><p className="text-xl font-bold">৳{Number(value).toLocaleString()}</p></div>
        ))}
      </div>
      <div className={box}>
        <p className="font-bold">Pickup stores</p>
        {data.stores.map((s: any) => <p key={s.id}>{s.name} <span className="text-muted-foreground">ID {s.id}</span></p>)}
        {!data.stores.length && <p className="text-muted-foreground">No stores found.</p>}
      </div>
      <div className={`${box} divide-y divide-border`}>
        {!data.parcels.length && <p className="text-muted-foreground">No Carrybee parcels booked yet.</p>}
        {pg.pageItems.map((p: any) => {
          const d = p.details
          const status = String(d?.transfer_status || "")
          return (
            <div key={p.consignmentId} className="space-y-1 py-2">
              <p><Link className="font-semibold underline" href={`/admin/orders/${p.order.id}`}>{p.order.orderNumber}</Link> · {p.order.shippingName} · {p.consignmentId}</p>
              <p className="text-muted-foreground">
                {d ? `${status} · collect ৳${d.collectable_amount ?? 0} · collected ৳${d.collected_amount ?? 0} · payment ${d.payment_status || "—"}${d.invoice_id ? ` (${d.invoice_id})` : ""}` : "Carrybee did not answer for this parcel"}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="danger-soft" disabled={busy} onClick={async () => {
                  let reason = ""
                  const ok = await confirmDialog({
                    title: `Cancel parcel ${p.consignmentId}?`,
                    description: <label className="block">Why are you cancelling it?<input className={`${controlClass} mt-2`} onChange={(e) => (reason = e.target.value)} /></label>,
                    confirmLabel: "Cancel parcel",
                    cancelLabel: "Keep it",
                    tone: "danger",
                  })
                  if (!ok) return
                  if (!reason.trim()) return toast.error("Write a reason to cancel the parcel")
                  send({ action: "cancel", consignmentId: p.consignmentId, reason }, "Cancellation sent")
                }}>Cancel parcel</Button>
                <Button size="sm" variant="secondary" disabled={busy} onClick={async () => {
                  if (await confirmDialog({ title: "Ask Carrybee to collect this parcel back?", description: `Consignment ${p.consignmentId}, from ${p.order.shippingName}.`, confirmLabel: "Request return" })) send({ action: "return", consignmentId: p.consignmentId }, "Return pickup requested")
                }}>Request return pickup</Button>
              </div>
            </div>
          )
        })}
      </div>
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
