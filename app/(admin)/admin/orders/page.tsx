import { withLinePhotos } from "@/lib/variantImage"
import prisma from "@/lib/prisma"
import { pageSize } from "@/lib/pageSize"
import OrdersFilters from "./OrdersFilters"
import { findDuplicates } from "@/lib/orderRisk"
import OrdersBulkClient from "./OrdersBulkClient"
import AdminPagination from "@/components/admin/AdminPagination"
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader"
import { AdminCard } from "@/components/admin/ui/AdminCard"
import { getCustomerRiskBatch } from "@/lib/customerRisk"
import { serialize } from "@/lib/utils"
import { Download, ShoppingCart, PlusCircle } from "lucide-react"
import Link from "next/link"
import { Button, buttonClass } from "@/components/admin/ui/Button"

export const dynamic = "force-dynamic"


export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string
    status?: string
    paymentMethod?: string
    channel?: string
    page?: string
  }>
}) {
  const params = await searchParams
  const PAGE_SIZE = pageSize((params as { per?: string }).per)
  const search = params.search || ""
  const status = params.status || ""
  const paymentMethod = params.paymentMethod || ""
  const channel = params.channel || ""
  const page = Math.max(1, parseInt(params.page || "1"))
  const skip = (page - 1) * PAGE_SIZE

  const where: any = {
    ...(search
      ? {
          OR: [
            { orderNumber: { contains: search, mode: "insensitive" } },
            { shippingName: { contains: search, mode: "insensitive" } },
            { shippingPhone: { contains: search } },
          ],
        }
      : {}),
    ...(status ? { status } : {}),
    ...(paymentMethod ? { paymentMethod } : {}),
    ...(channel ? { channel } : {}),
  }

  const [orders, total] = await Promise.all([
    prisma.order
      .findMany({
        where,
        include: {
          user: true,
          items: { select: { id: true, productName: true, size: true, color: true, quantity: true, product: { select: { images: { orderBy: { sortOrder: "asc" }, select: { url: true, alt: true } } } } } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take: PAGE_SIZE,
      })
      .then((rows) => rows.map(withLinePhotos))
      .catch(() => []),
    prisma.order.count({ where }).catch(() => 0),
  ])

  const totalPages = Math.ceil(total / PAGE_SIZE)
  const serializedOrders = serialize(orders, { keepCost: true })

  const riskMap = await getCustomerRiskBatch(
    orders.map((o: any) => o.shippingPhone)
  ).catch(() => new Map())
  const riskByPhone = Object.fromEntries(riskMap)

  const duplicates = await findDuplicates(orders.map((o: any) => o.id)).catch(() => ({}))

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="All orders"
        description="Confirm, pack and send customer orders."
        badge={
          <span className="rounded-full bg-muted/70 px-2.5 py-0.5 text-xs font-bold text-foreground">
            {total} total
          </span>
        }
        actions={
          <>
            <a href={`/api/admin/orders/export${status ? `?status=${status}` : ""}`} className={buttonClass("secondary", "sm")}>
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Export CSV</span>
            </a>
            <Button href="/admin/orders/new" size="sm">
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Create order</span>
            </Button>
          </>
        }
      />

      <AdminCard noPadding>
        <OrdersFilters
          currentSearch={search}
          currentStatus={status}
          currentPayment={paymentMethod}
          currentChannel={channel}
        />
        <OrdersBulkClient
          orders={serializedOrders as any}
          riskByPhone={riskByPhone}
          duplicates={duplicates}
        />
        <div className="p-4 border-t border-border bg-muted/50">
          <AdminPagination
            page={page}
            totalPages={totalPages}
            basePath="/admin/orders"
          />
        </div>
      </AdminCard>
    </div>
  )
}
