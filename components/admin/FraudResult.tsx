"use client"

import { statusLabel } from "@/components/admin/ui/StatusBadge"
import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Loader2, RefreshCw, TriangleAlert } from "lucide-react"

const card = "rounded-2xl border border-border bg-card p-4"
const percent = (n: number | null | undefined) => (n === null || n === undefined ? "—" : `${Math.round(n)}%`)
const TONE: Record<string, [string, string, string]> = {
  HIGH: ["border-danger-line bg-danger-soft", "text-danger", "High risk. Take an advance or confirm by phone."],
  MEDIUM: ["border-warning-line bg-warning-soft", "text-warning", "Some returns. Call before sending."],
  LOW: ["border-success-line bg-success-soft", "text-success", "Good record. Safe to send."],
  NEW: ["border-border bg-muted", "text-muted-foreground", "No delivery history found."],
}

export default function FraudResult({ phone, showOrders = true, onLevel }: { phone: string; showOrders?: boolean; onLevel?: (level: string) => void }) {
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(true)

  const run = useCallback(async () => {
    setBusy(true)
    setError("")
    try {
      const r = await fetch(`/api/admin/fraud-check?phone=${encodeURIComponent(phone)}`)
      const out = await r.json()
      if (!r.ok) throw new Error(out.error || "Check failed")
      setData(out)
      onLevel?.(out.level)
    } catch (e: any) {
      setError(e.message || "Check failed")
    }
    setBusy(false)
  }, [phone]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    run()
  }, [run])

  if (error) return <p className="text-sm text-danger">{error}</p>
  if (!data) return <p className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Checking couriers…</p>
  const { own, courier, orders, network, networkError, level } = data
  const [box, ink, advice] = TONE[level] || TONE.NEW

  // the courier service's totals when it has any, otherwise our own orders
  const fromNetwork = !!network?.total
  const total = fromNetwork ? network.total : own.totalOrders
  const success = fromNetwork ? network.success : own.delivered
  const failed = fromNetwork ? network.cancel : own.returnedOrCancelled
  const settled = fromNetwork ? total : success + failed
  const score = fromNetwork && network.score !== null ? network.score : settled ? (success / settled) * 100 : null

  return (
    <div className="space-y-3 text-sm">
      <div className={`flex items-center gap-4 rounded-2xl border p-4 ${box}`}>
        <div className={`font-heading text-3xl font-bold ${ink}`}>{percent(score)}</div>
        <div>
          <p className={`font-bold ${ink}`}>{level === "NEW" ? "New customer" : `${statusLabel(level)} risk`}</p>
          <p className="text-xs text-muted-foreground">{advice}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {[["Parcels", total, "text-foreground"], ["Delivered", success, "text-success"], ["Returned", failed, "text-danger"]].map(([label, value, tone]) => (
          <div key={label as string} className="rounded-2xl border border-border bg-card py-3">
            <p className={`font-heading text-xl font-bold ${tone}`}>{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className={`${card} space-y-3`}>
        <p className="font-bold">By courier</p>
        {network?.couriers.some((c: any) => c.total > 0) ? (
          network.couriers.filter((c: any) => c.total > 0).map((c: any) => (
            <div key={c.courier} className="space-y-1">
              <p className="flex justify-between text-xs"><span className="font-semibold capitalize">{c.courier}</span><span className="text-muted-foreground">{c.success} of {c.total} · {percent(c.delivered)}</span></p>
              <div className="h-2 overflow-hidden rounded-full bg-danger-soft" aria-hidden><div className="h-full rounded-full bg-success" style={{ width: `${Math.min(100, c.delivered)}%` }} /></div>
            </div>
          ))
        ) : (
          <p className="text-xs text-muted-foreground">{network ? "No courier history for this number." : networkError || "The courier service did not answer."}</p>
        )}
        {courier && (
          <p className="border-t border-border pt-2 text-xs text-muted-foreground">
            Steadfast: {percent(courier.deliveryRatio)} delivered, {percent(courier.returnRatio)} returned{courier.volume && `, volume ${courier.volume}`}
          </p>
        )}
      </div>

      {(network?.unresolvedReports > 0 || network?.reports.length > 0 || courier?.totalReports > 0 || courier?.doubtful) && (
        <div className="space-y-1.5 rounded-2xl border border-danger-line bg-danger-soft p-4 text-danger">
          <p className="flex items-center gap-2 font-bold"><TriangleAlert className="h-4 w-4" />Reports from other shops</p>
          {courier?.totalReports > 0 && <p className="text-xs">{courier.totalReports} on Steadfast {courier.categories.join(", ")}</p>}
          {courier?.doubtful && !courier.totalReports && <p className="text-xs">Steadfast marks this number doubtful.</p>}
          {network?.reports.map((r: any, i: number) => (
            <p key={i} className="text-xs">{r.url ? <a className="underline" href={r.url} target="_blank" rel="noreferrer">{r.title}</a> : r.title}{r.courier && ` · ${r.courier}`}{r.status && ` · ${r.status}`}</p>
          ))}
        </div>
      )}

      <div className={`${card} space-y-2`}>
        <p className="font-bold">Your shop</p>
        <p className="text-xs text-muted-foreground">{own.totalOrders} orders · {own.delivered} delivered · {own.returnedOrCancelled} returned or cancelled · {own.pending} open</p>
        {showOrders && orders.slice(0, 5).map((o: any) => (
          <p key={o.id} className="flex justify-between border-t border-border pt-2 text-xs">
            <Link className="font-semibold text-bunny-blue hover:underline" href={`/admin/orders/${o.id}`}>{o.orderNumber}</Link>
            <span>{statusLabel(o.status)} · ৳{Number(o.total).toLocaleString()}</span>
          </p>
        ))}
      </div>

      <button type="button" onClick={run} disabled={busy} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card text-xs font-semibold disabled:opacity-60">
        <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />Check again
      </button>
    </div>
  )
}
