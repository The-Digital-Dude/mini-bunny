import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { pageSize } from "@/lib/pageSize"
import { Button } from "@/components/admin/ui/Button"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import AdminPagination from "@/components/admin/AdminPagination"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Eye, Plus } from "lucide-react"


export default async function PurchaseOrdersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: pageParam } = await searchParams
  const PAGE_SIZE = pageSize(((await searchParams) as { size?: string }).size)
  const page = Math.max(1, parseInt(pageParam || "1") || 1)
  const [purchaseOrders, total] = await Promise.all([
    prisma.purchaseOrder.findMany({
      orderBy: { createdAt: "desc" },
      include: { supplier: true, items: true },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.purchaseOrder.count(),
  ])
  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="space-y-4">
      <PageHeader
        title="Purchase orders"
        description="Stock you have ordered from suppliers."
        actions={<Button href="/admin/purchase-orders/new"><Plus className="h-4 w-4" /> New purchase order</Button>}
      />

      <Card>
        <CardContent className="p-0">
          <Table className="admin-table-cards">
            <TableHeader>
              <TableRow>
                <TableHead>PO Number</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total Cost</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchaseOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                    No purchase orders yet.
                  </TableCell>
                </TableRow>
              ) : (
                purchaseOrders.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell className="font-mono text-xs font-medium">{po.poNumber}</TableCell>
                    <TableCell data-label="Supplier">{po.supplier.name}</TableCell>
                    <TableCell data-label="Items">{po.items.length}</TableCell>
                    <TableCell data-label="Total Cost" className="font-mono">৳{Number(po.totalCost).toLocaleString()}</TableCell>
                    <TableCell data-label="Status">
                      <StatusBadge status={po.status} />
                    </TableCell>
                    <TableCell data-label="Date">{new Date(po.createdAt).toLocaleDateString("en-BD")}</TableCell>
                    <TableCell className="text-right">
                      <Button href={`/admin/purchase-orders/${po.id}`} variant="ghost" size="icon" aria-label={`View ${po.poNumber}`}><Eye className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <AdminPagination page={page} totalPages={totalPages} basePath="/admin/purchase-orders" />
        </CardContent>
      </Card>
    </div>
  )
}
