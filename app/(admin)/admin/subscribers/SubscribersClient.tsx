"use client"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { Mail, UserX, Download } from "lucide-react"
import { toast } from "sonner"

export default function SubscribersClient({ data }: { data: any[] }) {
  const [subscribers, setSubscribers] = useState(data)
  const [search, setSearch] = useState("")

  const filtered = subscribers.filter((s) =>
    s.email.toLowerCase().includes(search.toLowerCase()) ||
    (s.name || "").toLowerCase().includes(search.toLowerCase())
  )

  const pg = usePagination(filtered, 25)
  const active = subscribers.filter((s) => !s.unsubscribedAt)
  const unsub = subscribers.filter((s) => !!s.unsubscribedAt)

  const unsubscribe = async (email: string) => {
    if (!(await confirmDialog({ title: `Unsubscribe ${email}?`, description: "They will stop getting marketing email.", confirmLabel: "Unsubscribe", tone: "danger" }))) return
    const res = await fetch("/api/admin/subscribers/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    })
    if (res.ok) {
      setSubscribers((prev) => prev.map((s) => s.email === email ? { ...s, unsubscribedAt: new Date().toISOString() } : s))
      toast.success("Unsubscribed")
    } else {
      toast.error("Failed")
    }
  }

  const exportCSV = () => {
    const rows = [["Email", "Name", "Provider", "Subscribed", "Unsubscribed"]]
    filtered.forEach((s) => rows.push([s.email, s.name || "", s.provider || "brevo", s.createdAt?.slice(0,10) || "", s.unsubscribedAt?.slice(0,10) || ""]))
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
    a.download = "subscribers.csv"
    a.click()
  }

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Total</p>
          <p className="text-2xl font-bold mt-1">{subscribers.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Active</p>
          <p className="text-2xl font-bold mt-1 text-success">{active.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Unsubscribed</p>
          <p className="text-2xl font-bold mt-1 text-danger">{unsub.length}</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search email or name…" aria-label="Search email or name"
          className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-warning"
        />
        <button
          onClick={exportCSV}
          className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="w-full overflow-x-auto">
<table className="admin-table-cards w-full text-sm">
          <thead className="bg-muted border-b">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Email</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Name</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Provider</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Subscribed</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
              <th className="text-right px-4 py-3 font-medium text-muted-foreground">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">No subscribers found.</td></tr>
            )}
            {pg.pageItems.map((s) => (
              <tr key={s.id} className="hover:bg-muted transition-colors">
                <td className="px-4 py-3 font-medium flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  {s.email}
                </td>
                <td data-label="Name" className="px-4 py-3 text-muted-foreground">{s.name || "—"}</td>
                <td data-label="Provider" className="px-4 py-3">
                  <span className="text-xs bg-secondary text-primary px-2 py-0.5 rounded-full font-medium capitalize">
                    {s.provider || "brevo"}
                  </span>
                </td>
                <td data-label="Subscribed" className="px-4 py-3 text-muted-foreground text-xs">
                  {s.createdAt ? new Date(s.createdAt).toLocaleDateString("en-BD") : "—"}
                </td>
                <td data-label="Status" className="px-4 py-3">
                  {s.unsubscribedAt ? (
                    <StatusBadge status="INACTIVE" label="Unsubscribed" size="sm" />
                  ) : (
                    <StatusBadge status="ACTIVE" size="sm" />
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {!s.unsubscribedAt && (
                    <button onClick={() => unsubscribe(s.email)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl hover:bg-danger-soft text-danger transition-colors" title="Unsubscribe" aria-label={`Unsubscribe ${s.email}`}>
                      <UserX className="w-4 h-4" />
                    </button>
                  )}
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
