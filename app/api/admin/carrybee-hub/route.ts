import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { carrybeeRequest, carrybeeStores } from "@/lib/carrybee"

export const dynamic = "force-dynamic"
export const maxDuration = 60

/** Carrybee has no balance or payout API, so this reads each recent parcel's details. */
export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const [stores, deliveries] = await Promise.all([
      carrybeeStores(),
      prisma.delivery.findMany({
        where: { courier: "CARRYBEE", consignmentId: { not: null } },
        include: { order: { select: { id: true, orderNumber: true, shippingName: true, status: true } } },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
    ])
    const parcels: any[] = []
    for (let i = 0; i < deliveries.length; i += 5) {
      parcels.push(...await Promise.all(deliveries.slice(i, i + 5).map(async (d) => {
        const details = await carrybeeRequest(`/api/v2/orders/${encodeURIComponent(d.consignmentId!)}/details`).catch(() => null)
        return { consignmentId: d.consignmentId, order: d.order, details }
      })))
    }
    return NextResponse.json({ stores, parcels })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 })
  }
}

export async function POST(req: Request) {
  const { error, session } = await requireAdmin()
  if (error) return error
  const { action, consignmentId, reason } = await req.json().catch(() => ({}))
  // only parcels booked from this shop
  const delivery = await prisma.delivery.findFirst({ where: { courier: "CARRYBEE", consignmentId: String(consignmentId || "") } })
  if (!delivery) return NextResponse.json({ error: "Parcel not found" }, { status: 404 })
  const path = `/api/v2/orders/${encodeURIComponent(delivery.consignmentId!)}`
  try {
    if (action === "cancel") {
      const text = String(reason || "").trim().slice(0, 190)
      if (!text) return NextResponse.json({ error: "Give a reason" }, { status: 400 })
      await carrybeeRequest(`${path}/cancel`, { cancellation_reason: text })
    } else if (action === "return") {
      await carrybeeRequest(`${path}/reverse-pickup`, {})
    } else return NextResponse.json({ error: "Unknown action" }, { status: 400 })
    await prisma.orderStatusLog.create({ data: { orderId: delivery.orderId, status: action === "cancel" ? "PROCESSING" : "DELIVERED", note: action === "cancel" ? `Carrybee parcel cancellation sent: ${reason}` : "Carrybee return pickup requested" } })
    await logAudit({ actorId: session!.user.id, actorEmail: session!.user.email, actorRole: session!.user.role, action: `courier.carrybee_${action}`, entityType: "Order", entityId: delivery.orderId, after: { consignmentId, reason } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 })
  }
}
