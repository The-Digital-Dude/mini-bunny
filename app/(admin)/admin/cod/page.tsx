"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { Button } from "@/components/admin/ui/Button"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"

const box = "rounded-2xl border border-border bg-card p-4 text-sm"
const LABEL: Record<string, string> = { ready: "Paid by courier, not marked yet", done: "Recorded", mismatch: "Amount differs", unknown: "No matching order" }

export default function CodPage() {
  const [data, setData] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const pg = usePagination<any>(data?.rows ?? [], 20)
  const load = useCallback(() => {
    fetch("/api/admin/cod").then((r) => r.json()).then(setData).catch(() => setData({ error: "Could not load" }))
  }, [])
  useEffect(load, [load])

  if (!data) return <p className="text-sm text-muted-foreground">Reading Steadfast payouts…</p>
  if (data.error) return <p className="text-sm text-danger">{data.error}</p>
  const ready = data.rows.filter((r: any) => r.state === "ready")
  const owed = data.waiting.reduce((s: number, w: any) => s + w.amount, 0)

  const mark = async () => {
    if (!(await confirmDialog({ title: `Mark ${ready.length} order(s) as paid?`, description: "These orders appear in a Steadfast payout with a matching amount.", confirmLabel: "Mark as paid" }))) return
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
      <PageHeader title="COD money" description={`Cash on delivery compared with the last ${data.payouts} Steadfast payout(s).`} />
      <div className={box}>
        <p className="font-bold">Delivered, not in a payout yet: ৳{owed.toLocaleString()} <span className="font-normal text-muted-foreground">before courier fees</span></p>
        {data.waiting.map((w: any) => (
          <p key={w.id}><Link className="underline" href={`/admin/orders/${w.id}`}>{w.orderNumber}</Link> · {w.name} · ৳{w.amount}</p>
        ))}
        {!data.waiting.length && <p className="text-muted-foreground">Nothing waiting.</p>}
      </div>
      <div className={box}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="font-bold">Parcels in payouts</p>
          <Button size="sm" loading={busy} disabled={!ready.length} onClick={mark}>Mark {ready.length} as paid</Button>
        </div>
        {!data.rows.length && <p className="text-muted-foreground">No parcels in payouts yet.</p>}
        {pg.pageItems.map((r: any) => (
          <p key={`${r.paymentId}-${r.consignmentId}`} className={`flex flex-wrap justify-between gap-2 border-t border-border py-1 ${r.state === "mismatch" ? "text-danger" : ""}`}>
            <span>{r.orderId ? <Link className="underline" href={`/admin/orders/${r.orderId}`}>{r.orderNumber}</Link> : r.orderNumber} · payout #{r.paymentId}</span>
            <span>৳{r.amount}{r.state === "mismatch" && ` (expected ৳${r.expected})`} · {LABEL[r.state]}</span>
          </p>
        ))}
      </div>
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
