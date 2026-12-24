"use client"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { StatusBadge, statusLabel } from "@/components/admin/ui/StatusBadge"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { XCircle, Pause, Play } from "lucide-react"
import { toast } from "sonner"

export default function SubscriptionsClient({ data }: { data: any[] }) {
  const [subs, setSubs] = useState(data)
  const [filter, setFilter] = useState("ALL")

  const filtered = filter === "ALL" ? subs : subs.filter((s) => s.status === filter)
  const pg = usePagination(filtered, 20)

  const patch = async (id: string, status: string) => {
    if (status === "CANCELLED" && !(await confirmDialog({ title: "Cancel this repeat order?", description: "No more orders will be created for it. This cannot be undone here.", confirmLabel: "Cancel repeat order", cancelLabel: "Keep", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/subscriptions/${id}`, { method: "PATCH", body: { status }, success: status === "ACTIVE" ? "Resumed" : status === "PAUSED" ? "Paused" : "Cancelled", error: "Could not update" })
    if (res.ok) setSubs((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)))
  }

  const counts = ["ACTIVE", "PAUSED", "CANCELLED", "EXPIRED"].reduce<Record<string, number>>(
    (acc, s) => { acc[s] = subs.filter((sub) => sub.status === s).length; return acc },
    {}
  )

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {["ACTIVE", "PAUSED", "CANCELLED", "EXPIRED"].map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={filter === s}
            onClick={() => setFilter(filter === s ? "ALL" : s)}
            className={`rounded-xl border p-4 text-left transition-all ${filter === s ? "border-primary bg-secondary" : "border-border bg-card hover:border-border"}`}
          >
            <p className="text-xs font-medium text-muted-foreground ">{statusLabel(s)}</p>
            <p className="text-2xl font-bold mt-1">{counts[s] ?? 0}</p>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="w-full overflow-x-auto">
<table className="admin-table-cards w-full text-sm">
          <thead className="bg-muted border-b">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Customer</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Plan / Product</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Next Order</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Orders</th>
              <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">No repeat orders found.</td></tr>
            )}
            {pg.pageItems.map((sub) => (
              <tr key={sub.id} className="hover:bg-muted transition-colors">
                <td className="px-4 py-3">
                  <p className="font-medium">{sub.customerEmail || sub.userId || "—"}</p>
                </td>
                <td data-label="Plan / Product" className="px-4 py-3">
                  <p className="font-medium">{sub.plan?.name || "—"}</p>
                  {sub.plan?.product?.name && (
                    <p className="text-xs text-muted-foreground">{sub.plan.product.name}</p>
                  )}
                </td>
                <td data-label="Status" className="px-4 py-3">
                  <StatusBadge status={sub.status} />
                </td>
                <td data-label="Next Order" className="px-4 py-3 text-muted-foreground">
                  {sub.nextOrderAt ? new Date(sub.nextOrderAt).toLocaleDateString("en-BD") : "—"}
                </td>
                <td data-label="Orders" className="px-4 py-3 text-muted-foreground">{sub.orderCount ?? 0}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    {sub.status === "ACTIVE" && (
                      <button onClick={() => patch(sub.id, "PAUSED")} title="Pause" aria-label="Pause" className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-warning-soft text-warning transition-colors">
                        <Pause className="w-4 h-4" />
                      </button>
                    )}
                    {sub.status === "PAUSED" && (
                      <button onClick={() => patch(sub.id, "ACTIVE")} title="Resume" aria-label="Resume" className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-success-soft text-success transition-colors">
                        <Play className="w-4 h-4" />
                      </button>
                    )}
                    {["ACTIVE", "PAUSED"].includes(sub.status) && (
                      <button onClick={() => patch(sub.id, "CANCELLED")} title="Cancel" aria-label="Cancel" className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-danger-soft text-danger transition-colors">
                        <XCircle className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
</div>
        <Pager {...pg} onPage={pg.setPage} />
      </div>
    </div>
  )
}
