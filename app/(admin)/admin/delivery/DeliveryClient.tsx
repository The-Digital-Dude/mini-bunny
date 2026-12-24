"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { format } from "date-fns"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { StatusBadge, statusLabel } from "@/components/admin/ui/StatusBadge"
import { toast } from "sonner"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type Delivery = {
  id: string
  orderId: string
  orderNumber: string
  customerName: string
  courier: string
  consignmentId: string | null
  trackingCode: string | null
  status: string
  createdAt: string
}

export function DeliveryClient({ 
  data,
  stats
}: { 
  data: Delivery[]
  stats: { totalSent: number; inTransit: number; delivered: number; failed: number }
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [refreshing, setRefreshing] = useState<string | null>(null)

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams)
    if (value && value !== "all") {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    router.push(`/admin/delivery?${params.toString()}`)
  }

  const handleRefreshStatus = async (orderId: string) => {
    setRefreshing(orderId)
    try {
      const res = await fetch(`/api/admin/delivery/${orderId}/refresh`, {
        method: "POST",
      })
      if (res.ok) {
        router.refresh()
      } else {
        toast.error((await res.json().catch(() => ({}))).error || "Could not refresh the status")
      }
    } catch (err) {
      toast.error("Could not reach the server")
    } finally {
      setRefreshing(null)
    }
  }

  const pg = usePagination(data, 20)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sent (Month)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSent}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Transit</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.inTransit}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivered</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">{stats.delivered}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed/Returned</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-danger">{stats.failed}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <Select 
          value={searchParams.get("courier") || "all"} 
          onValueChange={(val) => handleFilterChange("courier", val || "")}
        >
          <SelectTrigger className="w-[180px]" aria-label="Courier">
            <SelectValue placeholder="Courier" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Couriers</SelectItem>
            <SelectItem value="PATHAO">Pathao</SelectItem>
            <SelectItem value="CARRYBEE">Carrybee</SelectItem>
            <SelectItem value="STEADFAST">Steadfast</SelectItem>
          </SelectContent>
        </Select>

        <Select 
          value={searchParams.get("status") || "all"} 
          onValueChange={(val) => handleFilterChange("status", val || "")}
        >
          <SelectTrigger className="w-[180px]" aria-label="Status">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="PICKED_UP">Picked Up</SelectItem>
            <SelectItem value="IN_TRANSIT">In Transit</SelectItem>
            <SelectItem value="DELIVERED">Delivered</SelectItem>
            <SelectItem value="FAILED">Failed</SelectItem>
            <SelectItem value="RETURNED">Returned</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="md:rounded-2xl md:border md:border-border md:bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Order #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Courier</TableHead>
              <TableHead>Consignment ID</TableHead>
              <TableHead>Tracking Code</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  No deliveries found.
                </TableCell>
              </TableRow>
            ) : (
              pg.pageItems.map((delivery) => (
                <TableRow key={delivery.id}>
                  <TableCell className="font-medium">{delivery.orderNumber}</TableCell>
                  <TableCell data-label="Customer">{delivery.customerName}</TableCell>
                  <TableCell data-label="Courier">{statusLabel(delivery.courier)}</TableCell>
                  <TableCell data-label="Consignment ID">{delivery.consignmentId || "-"}</TableCell>
                  <TableCell data-label="Tracking code">{delivery.trackingCode || "-"}</TableCell>
                  <TableCell data-label="Date">{format(new Date(delivery.createdAt), 'MMM d, yyyy')}</TableCell>
                  <TableCell data-label="Status"><StatusBadge status={delivery.status} size="sm" /></TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleRefreshStatus(delivery.orderId)}
                      disabled={refreshing === delivery.orderId}
                    >
                      {refreshing === delivery.orderId ? "Refreshing..." : "Refresh Status"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
