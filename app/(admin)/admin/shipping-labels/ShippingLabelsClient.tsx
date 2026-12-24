"use client"
import { confirmBooking, okToBook } from "@/lib/riskWarning"
import { codAmountFor } from "@/lib/codAmount"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { Button } from "@/components/admin/ui/Button"
import { StatusBadge, statusLabel } from "@/components/admin/ui/StatusBadge"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { Package, Plus, ExternalLink, Truck } from "lucide-react"
import { toast } from "sonner"

export default function ShippingLabelsClient({ labels: initialLabels, pendingOrders }: { labels: any[]; pendingOrders: any[] }) {
  const [labels, setLabels] = useState(initialLabels)
  const pg = usePagination(labels, 20)
  const [creating, setCreating] = useState<string | null>(null)
  const [courier, setCourier] = useState<Record<string, string>>({})
  const [tab, setTab] = useState<"labels" | "create">("labels")

  const createLabel = async (orderId: string) => {
    const c = courier[orderId] || "STEADFAST"
    setCreating(orderId)
    try {
      if (c === "STEADFAST" || c === "CARRYBEE") {
        const order = pendingOrders.find((o) => o.id === orderId)
        if (!(await confirmBooking(c === "CARRYBEE" ? "Carrybee" : "Steadfast", order, codAmountFor(order)))) return
        if (!(await okToBook([orderId]))) return
        const booking = await fetch(`/api/courier/${c.toLowerCase()}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId }),
        })
        // 409: already booked, so only the label is still needed
        if (!booking.ok && booking.status !== 409) {
          toast.error((await booking.json().catch(() => ({}))).error || "Booking failed")
          return
        }
      }
      const res = await fetch("/api/admin/shipping-labels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, courier: c }),
      })
      if (res.ok) {
        const label = await res.json()
        toast.success(`Label created${label.consignmentId ? ` — consignment ${label.consignmentId}` : " (pending submission)"}`)
        setLabels((prev) => [{ ...label, order: pendingOrders.find((o) => o.id === orderId) }, ...prev])
        setTab("labels")
      } else {
        toast.error((await res.json().catch(() => ({}))).error || "Failed to create label")
      }
    } finally {
      setCreating(null)
    }
  }

  const updateTracking = async (id: string, trackingCode: string) => {
    if (!(await confirmDialog({ title: "Save this tracking code?", description: `${trackingCode}. The label will also be marked "On the way".`, confirmLabel: "Save" }))) return
    const res = await fetch(`/api/admin/shipping-labels/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackingCode, status: "IN_TRANSIT" }),
    })
    if (res.ok) {
      setLabels((prev) => prev.map((l) => (l.id === id ? { ...l, trackingCode, status: "IN_TRANSIT" } : l)))
      toast.success("Tracking updated")
    } else {
      toast.error("Could not save the tracking code")
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={tab === "labels" ? "primary" : "secondary"} aria-pressed={tab === "labels"} onClick={() => setTab("labels")}>All labels ({labels.length})</Button>
        <Button size="sm" variant={tab === "create" ? "primary" : "secondary"} aria-pressed={tab === "create"} onClick={() => setTab("create")}><Plus className="w-3.5 h-3.5" /> Create label ({pendingOrders.length} orders)</Button>
      </div>

      {tab === "create" && (
        <div className="rounded-xl border bg-card overflow-hidden">
          {pendingOrders.length === 0 ? (
            <p className="px-6 py-12 text-center text-muted-foreground">No confirmed orders awaiting labels.</p>
          ) : (
            <div className="w-full overflow-x-auto">
<table className="admin-table-cards w-full text-sm">
              <thead className="bg-muted border-b">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Order</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Recipient</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">COD</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Courier</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {pendingOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-muted">
                    <td className="px-4 py-3 font-mono font-medium">#{o.orderNumber}</td>
                    <td data-label="Recipient" className="px-4 py-3">
                      <p className="font-medium">{o.shippingName}</p>
                      <p className="text-xs text-muted-foreground">{o.shippingPhone} · {o.shippingDistrict}</p>
                    </td>
                    <td data-label="Cash to collect" className="px-4 py-3">
                      <span className="text-sm font-medium">৳{codAmountFor(o).toLocaleString()}</span>
                    </td>
                    <td data-label="Courier" className="px-4 py-3">
                      <select
                        value={courier[o.id] || "STEADFAST"}
                        aria-label={`Courier for ${o.orderNumber}`}
                        onChange={(e) => setCourier((c) => ({ ...c, [o.id]: e.target.value }))}
                        className="min-h-10 rounded-xl border border-input bg-card px-2 text-sm"
                      >
                        <option value="STEADFAST">Steadfast</option>
                        <option value="CARRYBEE">Carrybee</option>
                        <option value="PATHAO">Pathao</option>
                        <option value="REDX">RedX</option>
                        <option value="SUNDARBAN">Sundarban</option>
                        <option value="SA_PARIBAHAN">SA Paribahan</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" loading={creating === o.id} onClick={() => createLabel(o.id)}>
                        {creating === o.id ? "Creating…" : "Create"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
</div>
          )}
        </div>
      )}

      {tab === "labels" && (
        <div className="rounded-xl border bg-card overflow-hidden">
          {labels.length === 0 ? (
            <p className="px-6 py-12 text-center text-muted-foreground">No labels created yet.</p>
          ) : (
            <>
            <div className="w-full overflow-x-auto">
<table className="admin-table-cards w-full text-sm">
              <thead className="bg-muted border-b">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Order</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Courier</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Consignment</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Tracking</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {pg.pageItems.map((l) => (
                  <tr key={l.id} className="hover:bg-muted">
                    <td className="px-4 py-3">
                      <p className="font-mono font-medium">#{l.order?.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{l.order?.shippingName}</p>
                    </td>
                    <td data-label="Courier" className="px-4 py-3">
                      <span className="flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-muted-foreground" />
                        {statusLabel(l.courier)}
                      </span>
                    </td>
                    <td data-label="Consignment" className="px-4 py-3 font-mono text-xs text-muted-foreground">{l.consignmentId || "—"}</td>
                    <td data-label="Tracking" className="px-4 py-3">
                      {l.trackingCode ? (
                        <span className="font-mono text-xs">{l.trackingCode}</span>
                      ) : (
                        <input
                          placeholder="Enter tracking…"
                          aria-label={`Tracking code for ${l.order?.orderNumber}`}
                          className="min-h-10 w-36 rounded-xl border border-input bg-card px-2 text-sm"
                          onBlur={(e) => { if (e.target.value) updateTracking(l.id, e.target.value) }}
                        />
                      )}
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <StatusBadge status={l.status} size="sm" />
                    </td>
                    <td data-label="Created" className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(l.createdAt).toLocaleDateString("en-BD")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
</div>
            <Pager {...pg} onPage={pg.setPage} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
