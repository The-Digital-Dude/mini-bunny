"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

const NEXT = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"]
const button = "h-10 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold disabled:opacity-40 inline-flex items-center"

export default function StaffActions({ id, status, booked }: { id: string; status: string; booked: boolean }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const open = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"].includes(status)

  const send = async (url: string, method: string, body: object, done: string) => {
    setBusy(true)
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    setBusy(false)
    if (!res.ok) return toast.error((await res.json().catch(() => ({}))).error || "Failed")
    toast.success(done)
    router.refresh()
  }

  return (
    <div className="flex flex-wrap gap-2">
      {open && NEXT.slice(NEXT.indexOf(status) + 1).map((s) => (
        <button key={s} disabled={busy} className={button} onClick={() => confirm(`Mark as ${s.toLowerCase()}?`) && send(`/api/admin/orders/${id}/status`, "PATCH", { status: s }, "Updated")}>
          Mark {s.toLowerCase()}
        </button>
      ))}
      {open && !booked && ["steadfast", "carrybee"].map((c) => (
        <button key={c} disabled={busy} className={button} onClick={() => confirm(`Book a real parcel with ${c}?`) && send(`/api/courier/${c}`, "POST", { orderId: id }, "Parcel booked")}>
          Book {c}
        </button>
      ))}
      <a className={button} target="_blank" rel="noreferrer" href={`/print/orders/${id}/packing-slip`}>Packing slip</a>
    </div>
  )
}
