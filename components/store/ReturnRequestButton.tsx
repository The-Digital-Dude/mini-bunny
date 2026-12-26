"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

type Line = { id: string; productName: string; size: string; color: string; quantity: number }

const REASONS = ["Wrong size", "Damaged or defective", "Wrong item received", "Not as described", "Other"]

export default function ReturnRequestButton({ orderId, lines }: { orderId: string; lines: Line[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<Record<string, number>>({})
  const [reason, setReason] = useState("")
  const [note, setNote] = useState("")
  const [sending, setSending] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const items = Object.entries(picked).filter(([, q]) => q > 0).map(([orderItemId, quantity]) => ({ orderItemId, quantity }))
    if (!items.length) return toast.error("Choose at least one item")
    setSending(true)
    const res = await fetch("/api/store/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, items, reason, note }),
    })
    const data = await res.json().catch(() => ({}))
    setSending(false)
    if (!res.ok) return toast.error(data.error || "Could not send the request")
    toast.success("Return request sent. We will contact you soon.")
    setOpen(false)
    router.refresh()
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="px-5 py-2.5 rounded-full border border-bunny-navy text-bunny-navy text-sm font-bold hover:bg-bunny-muted">
        Request a return or exchange
      </button>
    )
  }

  return (
    <form onSubmit={submit} className="w-full space-y-4 text-left">
      <p className="font-bold text-sm">What would you like to return?</p>
      {lines.map((l) => (
        <label key={l.id} className="flex items-center justify-between gap-3 text-sm">
          <span>{l.productName} <span className="text-bunny-text-muted">({l.size} / {l.color})</span></span>
          <select
            aria-label={`Quantity of ${l.productName} to return`}
            value={picked[l.id] ?? 0}
            onChange={(e) => setPicked({ ...picked, [l.id]: Number(e.target.value) })}
            className="border border-bunny-border rounded-lg px-2 py-2 bg-white"
          >
            {Array.from({ length: l.quantity + 1 }).map((_, n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      ))}
      <select required aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} className="w-full border border-bunny-border rounded-lg px-3 py-3 bg-white text-sm">
        <option value="">Choose a reason</option>
        {REASONS.map((r) => <option key={r}>{r}</option>)}
      </select>
      <textarea aria-label="Details" value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Details (optional)" className="w-full border border-bunny-border rounded-lg px-3 py-2 text-sm" />
      <div className="flex gap-3">
        <button disabled={sending} className="px-5 py-2.5 rounded-full bg-[var(--c-pink,#C4336A)] text-white text-sm font-bold disabled:opacity-60">
          {sending ? "Sending..." : "Send request"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-5 py-2.5 text-sm">Cancel</button>
      </div>
    </form>
  )
}
