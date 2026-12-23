import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { runWorkflows } from "@/lib/workflowEngine"
import { requireAdmin } from "@/lib/auth"
import { logAudit } from "@/lib/auditLog"
import { sendOrderStatusUpdate } from "@/lib/email"
import { sendStatusSms } from "@/lib/statusSms"
import { moveStockForStatus, OrderError } from "@/lib/orderAdmin"

export async function POST(req: Request) {
  const session = await requireAdmin()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { ids, action, status } = await req.json()
  if (!ids?.length) return NextResponse.json({ error: "No orders selected" }, { status: 400 })

  if (action === "UPDATE_STATUS") {
    if (!status) return NextResponse.json({ error: "Status required" }, { status: 400 })

    const orders = await prisma.order.findMany({
      where: { id: { in: ids } },
      include: { user: { select: { email: true, name: true } }, items: true },
    })

    try {
      for (const order of orders) {
        await prisma.$transaction(async (tx) => {
          await moveStockForStatus(tx, order, status)
          await tx.order.update({ where: { id: order.id }, data: { status } })
        }, { timeout: 30000 })
      }
    } catch (e) {
      if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 })
      throw e
    }

    await logAudit({
      actorId: session.user.id,
      actorEmail: session.user.email,
      actorRole: session.user.role,
      action: "order.bulk_status_update",
      entityType: "Order",
      entityId: ids.join(","),
      after: { status, count: ids.length },
    })

    if (status !== "CANCELLED") {
      // only orders whose status really changed, a few at a time
      const changed = orders.filter((o) => o.status !== status)
      for (let i = 0; i < changed.length; i += 5) {
        await Promise.all(changed.slice(i, i + 5).map((o) => sendStatusSms(o.id, status)))
      }
    }

    // Fire-and-forget email notifications
    for (const order of orders) {
      runWorkflows("ORDER_STATUS_CHANGED", { orderId: order.id, orderNumber: order.orderNumber, status, total: Number(order.total), userId: order.userId, customerName: order.user?.name || order.shippingName, customerEmail: order.user?.email || order.guestEmail }).catch(() => {})
      const toEmail = order.user?.email || order.guestEmail
      // bulk cancelling stays silent; use an order's Cancel button to tell the customer
      if (toEmail && status !== "CANCELLED") {
        sendOrderStatusUpdate({
          to: toEmail,
          customerName: order.user?.name || order.shippingName,
          orderNumber: order.orderNumber,
          status,
        }).catch(() => {})
      }
    }

    return NextResponse.json({ updated: ids.length })
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 })
}
