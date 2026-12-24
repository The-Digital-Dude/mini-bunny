import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { carrybeeRequest } from "@/lib/carrybee"
import { applyCarrybeeStatus } from "@/lib/courierStatus"

export const maxDuration = 60

// Ask Carrybee about open parcels, 25 at a time. Customers are not messaged.
export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const after = String((await req.json().catch(() => ({}))).after || "")
  const parcels = await prisma.delivery.findMany({
    where: {
      courier: "CARRYBEE",
      consignmentId: { not: null },
      order: { status: { in: ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED"] } },
      ...(after ? { id: { gt: after } } : {}),
    },
    orderBy: { id: "asc" },
    take: 25,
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
      }
    }))
  }
  return NextResponse.json({ checked: parcels.length, changed, failed, after: parcels.length === 25 ? parcels[24].id : null })
}
