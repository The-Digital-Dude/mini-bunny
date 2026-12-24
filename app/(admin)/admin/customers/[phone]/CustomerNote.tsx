"use client"

import { useState } from "react"
import { toast } from "sonner"

export default function CustomerNote({ phone, initial }: { phone: string; initial: string }) {
  const [note, setNote] = useState(initial)
  return (
    <div className="space-y-2">
      <textarea className="h-24 w-full rounded-lg border border-border p-3 text-sm" aria-label="Note about this customer" placeholder="Note about this customer (only you see it)" value={note} onChange={(e) => setNote(e.target.value)} />
      <button className="h-9 rounded-xl bg-primary px-4 text-xs font-semibold text-white" onClick={async () => {
        const res = await fetch("/api/admin/customer-note", { method: "PUT", body: JSON.stringify({ phone, note }) })
        res.ok ? toast.success("Note saved") : toast.error("Could not save")
      }}>Save note</button>
    </div>
  )
}
