"use client"

import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loader2, Send, Trash2 } from "lucide-react"

export default function StockAlertActions({
  alertId, email, inStock,
}: {
  alertId: string
  email: string
  inStock: boolean
}) {
  const router = useRouter()
  const [loading, setLoading] = useState<"notify" | "delete" | null>(null)

  async function handleNotify() {
    setLoading("notify")
    try {
      const res = await fetch(`/api/admin/stock-alerts/${alertId}/notify`, { method: "POST" })
      if (res.ok) {
        toast.success(`Notification sent to ${email}`)
        router.refresh()
      } else {
        toast.error("Failed to send notification")
      }
    } finally {
      setLoading(null)
    }
  }

  async function handleDelete() {
    if (!(await confirmDialog({ title: "Remove this request?", description: `${email} will not be told when the item is back.`, confirmLabel: "Remove", tone: "danger" }))) return
    setLoading("delete")
    try {
      const res = await fetch(`/api/admin/stock-alerts/${alertId}`, { method: "DELETE" })
      if (res.ok) {
        toast.success("Alert removed")
        router.refresh()
      } else {
        toast.error("Failed to remove alert")
      }
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="flex items-center gap-1">
      {inStock && (
        <button
          onClick={handleNotify}
          disabled={!!loading}
          className="flex items-center gap-1 h-10 px-3 rounded-xl bg-success-soft border border-success-line text-success text-xs font-semibold hover:bg-success-soft transition-colors disabled:opacity-50"
        >
          {loading === "notify" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
          Notify
        </button>
      )}
      <button
        onClick={handleDelete}
        disabled={!!loading}
        aria-label={`Remove request from ${email}`}
        className="flex items-center justify-center w-10 h-10 rounded-xl border border-border text-muted-foreground hover:bg-danger-soft hover:text-danger hover:border-danger-line transition-colors disabled:opacity-50"
      >
        {loading === "delete" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
      </button>
    </div>
  )
}
