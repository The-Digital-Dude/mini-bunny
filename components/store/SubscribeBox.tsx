"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

type Plan = { id: string; name: string; intervalDays: number; discountPct: number }

export default function SubscribeBox({ plans, variants }: { plans: Plan[]; variants: { id: string; size: string; color: string; stock: number }[] }) {
  const router = useRouter()
  const [planId, setPlanId] = useState(plans[0]?.id ?? "")
  const [variantId, setVariantId] = useState(variants.find((v) => v.stock > 0)?.id ?? "")
  const [busy, setBusy] = useState(false)

  async function subscribe() {
    setBusy(true)
    const res = await fetch("/api/store/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId, variantId }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (res.status === 401) return router.push("/login")
    if (!res.ok) return toast.error(data.error || "Could not subscribe")
    toast.success("Subscribed. Pay cash on delivery for each order.")
  }

  const cls = "w-full border border-bunny-border rounded-lg px-3 py-2.5 bg-white text-sm"
  return (
    <div className="mt-6 border border-bunny-border rounded-xl p-4 space-y-3">
      <p className="text-sm font-bold">Subscribe and save</p>
      <select aria-label="Delivery frequency" className={cls} value={planId} onChange={(e) => setPlanId(e.target.value)}>
        {plans.map((p) => <option key={p.id} value={p.id}>{p.name} — every {p.intervalDays} days, {p.discountPct}% off</option>)}
      </select>
      <select aria-label="Size and colour" className={cls} value={variantId} onChange={(e) => setVariantId(e.target.value)}>
        {variants.map((v) => <option key={v.id} value={v.id} disabled={v.stock < 1}>{v.size} / {v.color}</option>)}
      </select>
      <button onClick={subscribe} disabled={busy || !variantId} className="w-full py-3 rounded-full bg-[var(--c-pink,#C4336A)] text-white text-sm font-bold disabled:opacity-60">
        {busy ? "Saving..." : "Start subscription"}
      </button>
    </div>
  )
}
