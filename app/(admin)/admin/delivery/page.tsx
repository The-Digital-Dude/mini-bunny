import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { DeliveryClient } from "./DeliveryClient"
import LinkParcels from "@/components/admin/LinkParcels"
import RefreshCarrybee from "@/components/admin/RefreshCarrybee"
import { startOfMonth, endOfMonth } from "date-fns"

export default async function DeliveryPage({
  searchParams,
}: {
  searchParams: Promise<{ courier?: string; status?: string }>
}) {
  const sp = await searchParams
  const courierFilter = sp.courier
  const statusFilter = sp.status

  const where: any = {}
  if (courierFilter) where.courier = courierFilter
  if (statusFilter) where.status = statusFilter

  const deliveries = await prisma.delivery.findMany({
    where,
    include: {
      order: {
        include: {
          user: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  const now = new Date()
  const startMonth = startOfMonth(now)
  const endMonth = endOfMonth(now)

  const monthStats = await prisma.delivery.groupBy({
    by: ['status'],
    where: {
      createdAt: {
        gte: startMonth,
        lte: endMonth,
      },
    },
    _count: {
      _all: true,
    },
  })

  const stats = {
    totalSent: 0,
    inTransit: 0,
    delivered: 0,
    failed: 0,
  }

  monthStats.forEach((stat) => {
    stats.totalSent += stat._count._all
    if (stat.status === "IN_TRANSIT") stats.inTransit += stat._count._all
    if (stat.status === "DELIVERED") stats.delivered += stat._count._all
    if (stat.status === "FAILED") stats.failed += stat._count._all
  })

  const formattedData = deliveries.map(d => ({
    id: d.id,
    orderId: d.orderId,
    orderNumber: d.order.orderNumber,
    customerName: d.order.user?.name || d.order.shippingName,
    courier: d.courier,
    consignmentId: d.consignmentId,
    trackingCode: d.trackingCode,
    status: d.status,
    createdAt: d.createdAt.toISOString(),
  }))

  return (
    <div className="space-y-4">
      <PageHeader title="Parcels" description="Every parcel sent to a courier and where it is now." />
      <RefreshCarrybee />
      <LinkParcels />
      <DeliveryClient data={formattedData} stats={stats} />
    </div>
  )
}
