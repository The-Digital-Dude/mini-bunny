"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/admin/ui/Button"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import type { PhotoReview } from "@/lib/photoReviews"

export default function PhotoReviewList({ reviews }: { reviews: PhotoReview[] }) {
  const router = useRouter()
  const [busy, setBusy] = useState("")

  async function act(orderId: string, action: "approve" | "delete") {
    if (action === "delete" && !(await confirmDialog({ title: "Delete this review?", confirmLabel: "Delete", tone: "danger" }))) return
    setBusy(orderId)
    const res = await fetch("/api/admin/photo-reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, action }) }).catch(() => null)
    setBusy("")
    if (!res?.ok) return toast.error("Could not save")
    router.refresh()
  }

  if (!reviews.length) return <p className="text-sm text-muted-foreground">No photo reviews yet. Ask for them from Follow-ups today.</p>
  return (
    <div className="space-y-3">
      {[...reviews].sort((a, b) => Number(a.approved) - Number(b.approved)).map((r) => (
        <div key={r.orderId} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {r.photo && <img src={r.photo} alt="" className="h-24 w-24 rounded-xl object-cover" />}
          <div className="mr-auto min-w-0 flex-1">
            <p className="font-bold">{r.name} · {r.rating} of 5</p>
            <p className="text-sm">{r.text || "No words"}</p>
            <p className="text-xs text-muted-foreground">{r.approved ? "Showing in the shop" : "Waiting for you"}</p>
          </div>
          {!r.approved && <Button size="sm" loading={busy === r.orderId} onClick={() => act(r.orderId, "approve")}>Approve</Button>}
          <Button size="sm" variant="ghost" onClick={() => act(r.orderId, "delete")}>Delete</Button>
        </div>
      ))}
    </div>
  )
}
