import prisma from "@/lib/prisma"
import { carrybeeRequest } from "@/lib/carrybee"
import { applyCarrybeeStatus } from "@/lib/courierStatus"

/** Ask Carrybee about open parcels, longest unchecked first. Customers are not messaged. */
export async function refreshCarrybee(take: number, checkedBefore = new Date()) {
  const parcels = await prisma.delivery.findMany({
    where: {
      courier: "CARRYBEE",
      consignmentId: { not: null },
      updatedAt: { lt: checkedBefore },
      order: { status: { in: ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED"] } },
    },
    orderBy: { updatedAt: "asc" },
    take,
    select: { id: true, orderId: true, consignmentId: true, order: { select: { orderNumber: true, status: true } } },
  })

  const changed: string[] = []
  const failed: string[] = []
  for (let i = 0; i < parcels.length; i += 5) {
    await Promise.all(parcels.slice(i, i + 5).map(async (p) => {
      try {
        const details = await carrybeeRequest(`/api/v2/orders/${encodeURIComponent(p.consignmentId!)}/details`)
        const result = await applyCarrybeeStatus(p.orderId, String(details?.transfer_status || ""), { quiet: true })
        if (result && result.orderStatus !== p.order.status) changed.push(`${p.order.orderNumber}: ${result.orderStatus.toLowerCase().replace(/_/g, " ")}`)
      } catch (e: any) {
        failed.push(`${p.order.orderNumber}: ${e.message || "no answer"}`)
        // to the back of the queue, so one bad parcel cannot hold up the rest
        await prisma.delivery.update({ where: { id: p.id }, data: { updatedAt: new Date() } }).catch(() => {})
      }
    }))
  }
  return { checked: parcels.length, changed, failed }
}
