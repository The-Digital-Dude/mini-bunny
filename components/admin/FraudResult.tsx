"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

const card = "rounded-2xl border border-slate-200 bg-white p-4 text-sm space-y-1.5"
const percent = (n: number | null) => (n === null ? "—" : `${Math.round(n)}%`)

export default function FraudResult({ phone, showOrders = true }: { phone: string; showOrders?: boolean }) {
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    fetch(`/api/admin/fraud-check?phone=${encodeURIComponent(phone)}`)
      .then(async (r) => {
        const out = await r.json()
        if (!r.ok) throw new Error(out.error || "Check failed")
        setData(out)
      })
      .catch((e) => setError(e.message))
  }, [phone])

  if (error) return <p className="text-sm text-rose-700">{error}</p>
  if (!data) return <p className="text-sm text-slate-500">Checking…</p>
  const { own, courier, orders } = data
  return (
    <div className="space-y-3">
      <div className={card}>
        <p className="font-bold">Your shop</p>
        <p>{own.totalOrders} orders · {own.delivered} delivered · {own.returnedOrCancelled} returned or cancelled · {own.pending} open</p>
        <p className="font-semibold">{own.riskLevel === "NEW" ? "Not enough history yet" : `${own.riskLevel} risk`}</p>
      </div>
      <div className={card}>
        <p className="font-bold">Steadfast</p>
        {courier ? (
          <>
            <p>Delivered {percent(courier.deliveryRatio)} · Cancelled {percent(courier.cancellationRatio)} · Returned {percent(courier.returnRatio)}{courier.volume && ` · Volume ${courier.volume}`}</p>
            {(courier.totalReports > 0 || courier.doubtful) && (
              <p className="font-semibold text-rose-700">{courier.totalReports} fraud report(s) {courier.categories.join(", ")}</p>
            )}
            {courier.level && <p className="font-semibold">{courier.level.toUpperCase()} risk</p>}
          </>
        ) : (
          <p className="text-slate-500">No answer from Steadfast. Check the keys in Settings, or your account may not include this check.</p>
        )}
      </div>
      {showOrders && orders.length > 0 && (
        <div className={card}>
          {orders.map((o: any) => (
            <p key={o.id}><Link className="underline font-semibold" href={`/admin/orders/${o.id}`}>{o.orderNumber}</Link> · {o.status} · ৳{Number(o.total).toLocaleString()}</p>
          ))}
        </div>
      )}
    </div>
  )
}
