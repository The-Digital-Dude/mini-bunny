import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { runWorkflows } from "@/lib/workflowEngine"
import { requireOrderStaff } from "@/lib/adminAuth"
import { sendOrderStatusUpdate, sendShippingDispatched, sendReviewRequestEmail } from "@/lib/email"
import {
  buildWhatsAppDeliveryUpdate,
  buildWhatsAppReviewRequest,
  buildWhatsAppOrderConfirmation,
  buildWaLink,
  sendWhatsAppMessage,
} from "@/lib/whatsapp"
import { sendStatusSms } from "@/lib/statusSms"
import { moveStockForStatus, OrderError } from "@/lib/orderAdmin"

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireOrderStaff()
  if (error) return error
  try {
    const { id } = await params
    const body = await req.json()
    const { status, paymentStatus } = body

    // staff move an open order forward; money, cancelling and returns stay with the admin
    if (session!.user.role !== "ADMIN") {
      const current = await prisma.order.findUnique({ where: { id }, select: { status: true } })
      const forward = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"]
      if (paymentStatus || !current || !forward.slice(0, 5).includes(current.status) || forward.indexOf(status) <= forward.indexOf(current.status)) {
        return NextResponse.json({ error: "Only an admin can make this change" }, { status: 403 })
      }
    }

    const updateData: any = {}
    if (status) updateData.status = status
    if (paymentStatus) {
      updateData.paymentStatus = paymentStatus
      updateData.payment = {
        update: { status: paymentStatus }
      }
    }

    // cancelling returns the items to stock; reviving a cancelled order takes them again
    const order = await prisma.$transaction(async (tx) => {
      if (status) {
        const current = await tx.order.findUnique({ where: { id }, include: { items: true } })
        if (current) await moveStockForStatus(tx, current, status)
      }
      return tx.order.update({
        where: { id },
        data: updateData,
        include: {
          user: { select: { email: true, name: true } },
          items: true,
          delivery: true,
        },
      })
    }, { timeout: 30000 })
    // customers hear about a cancellation only when the admin asks for it
    const quiet = status === "CANCELLED" && !body.notify

    // WhatsApp notification — Cloud API if configured, otherwise return wa.me link for manual send
    let waLink: string | null = null
    if (status && order.shippingPhone && !quiet) {
      const customerName = order.user?.name || order.shippingName
      let waMsg = ""

      if (status === "DELIVERED") {
        const itemNames = order.items.map((i: any) => i.productName).join(", ")
        waMsg = buildWhatsAppReviewRequest({
          customerName,
          orderNumber: order.orderNumber,
          productNames: itemNames || "Mini Bunny clothes",
        })
      } else {
        waMsg = buildWhatsAppDeliveryUpdate({
          customerName,
          orderNumber: order.orderNumber,
          status,
          courierName: body.courierName || order.delivery?.courier || "Courier",
          trackingNumber: body.trackingNumber || order.delivery?.trackingCode || undefined,
          trackingUrl: body.trackingUrl || undefined,
        })
      }

      const sent = await sendWhatsAppMessage(order.shippingPhone, waMsg).catch(() => false)
      if (!sent) waLink = buildWaLink(order.shippingPhone, waMsg)

    }

    if (status || paymentStatus === "PAID") {
      runWorkflows(status ? "ORDER_STATUS_CHANGED" : "PAYMENT_RECEIVED", { orderId: id, orderNumber: order.orderNumber, status, total: Number(order.total), userId: order.userId, customerName: order.user?.name || order.shippingName, customerEmail: order.user?.email || order.guestEmail }).catch(() => {})
    }

    if (status && !quiet) await sendStatusSms(id, status)

    if (status) {
      await prisma.orderStatusLog.create({
        data: { orderId: id, status, note: `Status updated to ${status} via Admin Panel` },
      })

      // Email notification (fire-and-forget)
      const toEmail = order.user?.email || order.guestEmail
      const customerName = order.user?.name || order.shippingName
      if (toEmail && !quiet) {
        if (status === "SHIPPED") {
          sendShippingDispatched({
            to: toEmail,
            customerName: customerName || "Customer",
            orderNumber: order.orderNumber,
            courierName: body.courierName || order.delivery?.courier || "Our courier",
            trackingNumber: body.trackingNumber || order.delivery?.trackingCode || "",
            trackingUrl: body.trackingUrl,
          }).catch(() => {})
        } else if (status === "DELIVERED") {
          const itemNames = order.items.map((i: any) => i.productName).join(", ")
          sendReviewRequestEmail({
            to: toEmail,
            customerName: customerName || "Customer",
            orderNumber: order.orderNumber,
            productNames: itemNames || "Mini Bunny clothes",
          }).catch(() => {})
        } else if (["CONFIRMED", "PROCESSING", "CANCELLED"].includes(status)) {
          sendOrderStatusUpdate({
            to: toEmail,
            customerName: customerName || "Customer",
            orderNumber: order.orderNumber,
            status,
            note: body.note,
          }).catch(() => {})
        }
      }
    }

    return NextResponse.json({ ...order, waLink })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error instanceof OrderError ? 400 : 500 })
  }
}
