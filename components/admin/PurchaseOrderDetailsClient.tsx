"use client"

import { apiAction } from "@/components/admin/ui/apiAction"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function PurchaseOrderDetailsClient({ initialPO }: { initialPO: any }) {
  const router = useRouter()
  const [po, setPo] = useState(initialPO)
  const [loading, setLoading] = useState(false)

  async function updateStatus(status: "RECEIVED" | "CANCELLED") {
    if (status === "RECEIVED" && !(await confirmDialog({ title: `Mark ${po.poNumber} as received?`, description: "This adds the stock to inventory and cannot be undone.", confirmLabel: "Mark received" }))) return
    if (status === "CANCELLED" && !(await confirmDialog({ title: `Cancel ${po.poNumber}?`, confirmLabel: "Cancel order", cancelLabel: "Keep it", tone: "danger" }))) return

    setLoading(true)
    try {
      const res = await apiAction(`/api/admin/purchase-orders/${po.id}`, {
        method: "PATCH",
        body: { status },
        success: status === "RECEIVED" ? "Stock updated and order marked received" : "Purchase order cancelled",
        error: "Failed to update",
      })
      if (res.ok) {
        setPo({ ...po, status: res.data.purchaseOrder.status })
        router.refresh()
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title={po.poNumber}
        description={`${po.supplier.name} · ${new Date(po.createdAt).toLocaleDateString("en-BD")}`}
        backHref="/admin/purchase-orders"
        badge={<StatusBadge status={po.status} />}
      />

      <Card>
        <CardHeader><CardTitle>Items</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {po.items.map((item: any) => (
              <div key={item.id} className="flex justify-between items-center border-b pb-4 last:border-0 last:pb-0">
                <div>
                  <p className="font-medium">{item.variant.product.name}</p>
                  <p className="text-sm text-muted-foreground">{item.variant.size} / {item.variant.color}</p>
                </div>
                <div className="text-right">
                  <p>৳{item.costPrice} x {item.quantity}</p>
                  <p className="font-bold">৳{(item.costPrice * item.quantity).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 pt-4 border-t flex justify-between font-bold text-lg">
            <span>Total Cost</span>
            <span>৳{Number(po.totalCost).toLocaleString()}</span>
          </div>
        </CardContent>
      </Card>

      {po.note && (
        <Card>
          <CardHeader><CardTitle>Note</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground">{po.note}</CardContent>
        </Card>
      )}

      {po.status === "PENDING" && (
        <div className="flex gap-3">
          <Button disabled={loading} onClick={() => updateStatus("RECEIVED")}>
            Mark as Received
          </Button>
          <Button variant="destructive" disabled={loading} onClick={() => updateStatus("CANCELLED")}>
            Cancel Order
          </Button>
        </div>
      )}
    </div>
  )
}
