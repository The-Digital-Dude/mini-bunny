"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

export default function PendingMembers({ rows }: { rows: { id: string; name: string; plan: string; price: number }[] }) {
  const router = useRouter()
  if (!rows.length) return null

  async function set(id: string, status: "ACTIVE" | "CANCELLED") {
    const ok = await confirmDialog(status === "ACTIVE"
      ? { title: "Payment received?", description: "This starts the membership.", confirmLabel: "Activate" }
      : { title: "Cancel this request?", description: "The customer will not get the membership.", confirmLabel: "Cancel request", cancelLabel: "Keep", tone: "danger" })
    if (!ok) return
    const res = await apiAction("/api/admin/membership-subscriptions", { method: "PATCH", body: { id, status }, success: status === "ACTIVE" ? "Membership activated" : "Request cancelled", error: "Could not update" })
    if (res.ok) router.refresh()
  }

  const pg = usePagination(rows, 20)

  return (
    <div className="rounded-2xl border border-warning-line bg-card divide-y divide-border">
      <p className="p-4 font-semibold">Waiting for payment ({rows.length})</p>
      {pg.pageItems.map((r) => (
        <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>{r.name} — {r.plan} (৳{r.price.toLocaleString()})</span>
          <span className="flex gap-2">
            <Button size="sm" onClick={() => set(r.id, "ACTIVE")}>Payment received</Button>
            <Button size="sm" variant="outline" onClick={() => set(r.id, "CANCELLED")}>Cancel</Button>
          </span>
        </div>
      ))}
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
