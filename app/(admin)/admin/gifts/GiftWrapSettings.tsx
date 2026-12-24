"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function GiftWrapSettings({ enabled, charge }: { enabled: boolean; charge: number }) {
  const router = useRouter()
  const [on, setOn] = useState(enabled)
  const [fee, setFee] = useState(String(charge))
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: { gift_wrap_enabled: String(on), gift_wrap_charge: String(Math.max(0, Number(fee) || 0)) } }),
    })
    setBusy(false)
    if (!res.ok) return toast.error("Could not save")
    toast.success("Saved")
    router.refresh()
  }

  return (
    <div className="flex flex-wrap items-end gap-4 bg-card p-5 rounded-2xl border border-border">
      <label className="flex items-center gap-2 text-sm font-medium h-9">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
        Offer gift wrap
      </label>
      <label className="text-xs font-medium space-y-1">
        Fee (৳)
        <Input type="number" aria-label="Gift wrap fee" min="0" value={fee} onChange={(e) => setFee(e.target.value)} className="w-32" />
      </label>
      <Button onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
      <p className="text-xs text-muted-foreground basis-full">The description and suggested messages are in Site Content → Gifts &amp; hampers.</p>
    </div>
  )
}
