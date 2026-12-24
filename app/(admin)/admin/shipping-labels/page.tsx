import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import LoadOlder, { listLimit } from "@/components/admin/LoadOlder"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import ShippingLabelsClient from "./ShippingLabelsClient"

export const dynamic = "force-dynamic"

export default async function ShippingLabelsPage({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  const limit = listLimit((await searchParams).limit, 200)
  const session = await requireAdmin()
  if (!session) redirect("/login")

  const rawLabels = await prisma.shippingLabel.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  })

  const labelledOrderIds = rawLabels.map((l) => l.orderId)
  const labelOrders = labelledOrderIds.length > 0
    ? await prisma.order.findMany({ where: { id: { in: labelledOrderIds } }, select: { id: true, orderNumber: true, shippingName: true, shippingPhone: true, shippingAddress: true, shippingDistrict: true, total: true, paymentMethod: true } })
    : []
  const orderMap = Object.fromEntries(labelOrders.map((o) => [o.id, o]))
  const labels = rawLabels.map((l) => ({ ...l, order: orderMap[l.orderId] ?? null }))
  const pendingOrders = await prisma.order.findMany({
    where: {
      status: { in: ["CONFIRMED", "PROCESSING", "PACKED"] },
      ...(labelledOrderIds.length > 0 ? { id: { notIn: labelledOrderIds } } : {}),
    },
    select: { id: true, orderNumber: true, shippingName: true, shippingPhone: true, shippingAddress: true, shippingArea: true, shippingDistrict: true, total: true, paymentMethod: true, paymentStatus: true, channel: true, amountPaid: true, depositAmount: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Parcel labels" description="Create and track courier labels for Steadfast, Carrybee and other couriers." />
      <ShippingLabelsClient labels={JSON.parse(JSON.stringify(labels))} pendingOrders={JSON.parse(JSON.stringify(pendingOrders))} />
      <LoadOlder shown={rawLabels.length} limit={limit} step={200} />
    </div>
  )
}
