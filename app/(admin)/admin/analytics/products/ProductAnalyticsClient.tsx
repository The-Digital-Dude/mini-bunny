"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { apiAction } from "@/components/admin/ui/apiAction"
import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import Link from "next/link"
import Image from "next/image"

type Row = {
  product: { id: string; name: string; slug: string; images: { url: string }[] }
  revenue: number; unitsSold: number; orders: number; views: number; conversionRate: string
}

export default function ProductAnalyticsClient() {
  const [rows, setRows] = useState<Row[]>([])
  const [period, setPeriod] = useState("30")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    apiAction(`/api/admin/analytics/products?days=${period}`, { method: "GET", error: "Could not load product sales" })
      .then(res => { setRows(res.ok ? res.data.rows || [] : []); setLoading(false) })
  }, [period])

  const pg = usePagination(rows, 20)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{rows.length} products · last {period} days</p>
        <Select value={period} onValueChange={v => setPeriod(v ?? period)}>
          <SelectTrigger aria-label="Period" className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
            <SelectItem value="365">Last year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
              <TableHead className="text-right">Units sold</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Views</TableHead>
              <TableHead className="text-right">Views that bought</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>}
            {!loading && rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No sales data for this period.</TableCell></TableRow>}
            {pg.pageItems.map((r, i) => (
              <TableRow key={r.product.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground w-5">{i + 1}</span>
                    {r.product.images[0] && (
                      <img src={r.product.images[0].url} alt={r.product.name} className="w-8 h-8 rounded object-cover" />
                    )}
                    <Link href={`/admin/products/${r.product.id}`} className="text-sm font-medium hover:underline line-clamp-1 max-w-[200px]">
                      {r.product.name}
                    </Link>
                  </div>
                </TableCell>
                <TableCell data-label="Revenue" className="text-right font-medium">৳{r.revenue.toLocaleString()}</TableCell>
                <TableCell data-label="Units sold" className="text-right">{r.unitsSold}</TableCell>
                <TableCell data-label="Orders" className="text-right">{r.orders}</TableCell>
                <TableCell data-label="Views" className="text-right text-muted-foreground">{r.views}</TableCell>
                <TableCell data-label="Views that bought" className="text-right">
                  {r.conversionRate}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
