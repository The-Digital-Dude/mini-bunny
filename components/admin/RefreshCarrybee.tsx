"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

export default function RefreshCarrybee() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState<{ checked: number; changed: string[]; failed: string[] } | null>(null)

  async function run() {
    setBusy(true)
    const total = { checked: 0, changed: [] as string[], failed: [] as string[] }
    let after: string | null = ""
    try {
      while (after !== null) {
        const res: Response = await fetch("/api/admin/orders/refresh-carrybee", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ after }) })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data) { toast.error(data?.error || "Could not refresh"); break }
        total.checked += data.checked
        total.changed.push(...data.changed)
        total.failed.push(...data.failed)
        setReport({ ...total })
        after = data.after
      }
    } catch {
      toast.error("Could not reach the server")
    }
    setBusy(false)
    router.refresh()
  }

  return (
    <div className="space-y-2 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" disabled={busy} onClick={run}><RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} />Refresh Carrybee statuses</Button>
        <p className="text-sm text-muted-foreground">Updates open orders from Carrybee. Customers are not messaged.</p>
      </div>
      {report && <p className="text-sm font-semibold">{busy ? "Checking… " : ""}{report.checked} checked, {report.changed.length} orders moved{report.failed.length ? `, ${report.failed.length} failed` : ""}</p>}
      {report && report.changed.length + report.failed.length > 0 && (
        <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">
          {report.changed.map((c) => <li key={c}>{c}</li>)}
          {report.failed.map((c) => <li key={c} className="text-danger">{c}</li>)}
        </ul>
      )}
    </div>
  )
}
