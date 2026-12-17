"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

export default function PendingMembers({ rows }: { rows: { id: string; name: string; plan: string; price: number }[] }) {
  const router = useRouter()
  if (!rows.length) return null

  async function set(id: string, status: "ACTIVE" | "CANCELLED") {
    const res = await fetch("/api/admin/membership-subscriptions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    })
    if (!res.ok) return toast.error("Could not update")
    toast.success(status === "ACTIVE" ? "Membership activated" : "Request cancelled")
    router.refresh()
  }

  return (
    <div className="border rounded-xl divide-y">
      <p className="p-4 font-semibold">Waiting for payment ({rows.length})</p>
      {rows.map((r) => (
        <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>{r.name} — {r.plan} (৳{r.price.toLocaleString()})</span>
          <span className="flex gap-2">
            <Button size="sm" onClick={() => set(r.id, "ACTIVE")}>Payment received</Button>
            <Button size="sm" variant="outline" onClick={() => set(r.id, "CANCELLED")}>Cancel</Button>
          </span>
        </div>
      ))}
    </div>
  )
}
