"use client"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { Button } from "@/components/admin/ui/Button"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { EmptyState } from "@/components/admin/ui/EmptyState"
import { FilePen } from "lucide-react"
import { toast } from "sonner"

interface Draft {
  id: string
  userId: string | null
  guestEmail: string | null
  subtotal: number
  discount: number
  total: number
  status: string
  note: string | null
  expiresAt: string | null
  createdAt: string
}

export default function DraftOrdersClient({ drafts }: { drafts: Draft[] }) {
  const [items, setItems] = useState(drafts)
  const pg = usePagination(items, 20)

  const cancel = async (id: string) => {
    if (!(await confirmDialog({ title: "Cancel this draft order?", description: "Its payment link stops working. This cannot be undone.", confirmLabel: "Cancel draft", cancelLabel: "Keep it", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/draft-orders/${id}`, { method: "PATCH", body: { status: "CANCELLED" }, success: "Draft order cancelled", error: "Could not cancel the draft" })
    if (res.ok) setItems((prev) => prev.map((d) => d.id === id ? { ...d, status: "CANCELLED" } : d))
  }

  const copyLink = (id: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/draft/${id}`)
      .then(() => toast.success("Link copied"))
      .catch(() => toast.error("Could not copy the link"))
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Draft orders" description="Orders prepared but not yet placed. Send the customer the link to finish them." />
      {items.length === 0 ? (
        <EmptyState icon={FilePen} title="No draft orders yet" />
      ) : (
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <table className="admin-table-cards w-full text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Draft</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Expires</th>
              <th className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {pg.pageItems.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-2 font-mono text-xs text-muted-foreground">{d.id.slice(0, 8)}</td>
                <td data-label="Customer" className="px-4 py-2">{d.guestEmail ?? (d.userId ? "Signed-in customer" : "—")}</td>
                <td data-label="Total" className="px-4 py-2 font-medium">৳{Number(d.total).toLocaleString()}</td>
                <td data-label="Status" className="px-4 py-2"><StatusBadge status={d.status} size="sm" /></td>
                <td data-label="Expires" className="px-4 py-2 text-muted-foreground text-xs">
                  {d.expiresAt ? new Date(d.expiresAt).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" }) : "—"}
                </td>
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="secondary" onClick={() => copyLink(d.id)}>Copy link</Button>
                    {d.status === "OPEN" && <Button size="sm" variant="danger-soft" onClick={() => cancel(d.id)}>Cancel</Button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager {...pg} onPage={pg.setPage} />
      </div>
      )}
    </div>
  )
}
