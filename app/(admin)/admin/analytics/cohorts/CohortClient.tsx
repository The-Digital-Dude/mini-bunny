"use client"

import { apiAction } from "@/components/admin/ui/apiAction"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"

type Row = {
  id: string; name: string; email: string; joined: string
  ltv: number; orderCount: number; avgOrderValue: number
  daysSinceLastOrder: number | null; segment: string
}

const SEGMENT_TONE = { VIP: "info", Loyal: "info", Active: "success", "At Risk": "warning", New: "neutral" } as const

export default function CohortClient() {
  const [rows, setRows] = useState<Row[]>([])
  const [summary, setSummary] = useState<{ totalLTV: number; segmentCounts: Record<string, number> } | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    apiAction("/api/admin/analytics/cohorts?topN=200", { method: "GET", error: "Could not load customers" })
      .then(res => {
        if (res.ok) { setRows(res.data.rows || []); setSummary({ totalLTV: res.data.totalLTV, segmentCounts: res.data.segmentCounts }) }
        setLoading(false)
      })
  }, [])

  const filtered = rows.filter(r =>
    !search || r.name.toLowerCase().includes(search.toLowerCase()) || r.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="col-span-2 sm:col-span-1 bg-card border border-border rounded-2xl p-3">
            <p className="text-xs text-muted-foreground">Total spent (top 200)</p>
            <p className="text-xl font-bold">৳{Math.round(summary.totalLTV).toLocaleString()}</p>
          </div>
          {Object.entries(summary.segmentCounts).map(([seg, count]) => (
            <div key={seg} className="bg-card border rounded-xl p-3">
              <p className="text-xs text-muted-foreground">{seg}</p>
              <p className="text-xl font-bold">{count}</p>
            </div>
          ))}
        </div>
      )}

      <Input
        aria-label="Search by name or email"
        placeholder="Search by name or email..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="max-w-xs"
      />

      <div className="rounded-md border bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Segment</TableHead>
              <TableHead className="text-right">Total spent (৳)</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Avg order</TableHead>
              <TableHead className="text-right">Last order</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>}
            {!loading && filtered.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No customers found.</TableCell></TableRow>}
            {filtered.map(r => (
              <TableRow key={r.id}>
                <TableCell>
                  <p className="font-medium text-sm">{r.name || "—"}</p>
                  <p className="text-xs text-muted-foreground">{r.email}</p>
                </TableCell>
                <TableCell data-label="Segment">
                  <StatusBadge status={r.segment} label={r.segment} tone={SEGMENT_TONE[r.segment as keyof typeof SEGMENT_TONE] ?? "neutral"} />
                </TableCell>
                <TableCell data-label="Total spent (৳)" className="text-right font-bold">৳{Math.round(r.ltv).toLocaleString()}</TableCell>
                <TableCell data-label="Orders" className="text-right">{r.orderCount}</TableCell>
                <TableCell data-label="Avg order" className="text-right text-muted-foreground">৳{Math.round(r.avgOrderValue).toLocaleString()}</TableCell>
                <TableCell data-label="Last order" className="text-right text-sm text-muted-foreground">
                  {r.daysSinceLastOrder !== null ? `${r.daysSinceLastOrder}d ago` : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
