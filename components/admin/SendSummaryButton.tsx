"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

// Emails yesterday's summary to the admin notification address right now.
export default function SendSummaryButton() {
  const [busy, setBusy] = useState(false)
  async function send() {
    setBusy(true)
    try {
      const res = await fetch("/api/admin/daily-summary", { method: "POST" })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || "Failed to send")
      toast.success(`Summary for ${d.date} sent to ${d.to}`)
    } catch (e: any) {
      toast.error(e.message || "Failed to send")
    } finally {
      setBusy(false)
    }
  }
  return <Button type="button" variant="outline" size="sm" onClick={send} disabled={busy}>{busy ? "Sending…" : "Email yesterday's summary"}</Button>
}
