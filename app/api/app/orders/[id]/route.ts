import { variantImage } from "@/lib/variantImage"
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireOrderStaff } from "@/lib/adminAuth"
import { codAmountFor } from "@/lib/codAmount"
import { getCustomerRiskBatch } from "@/lib/customerRisk"

/** One order for the app. Fields are listed by hand so cost prices never leave the server. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireOrderStaff()
  if (error) return error
  const { id } = await params
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      delivery: true,
      _count: { select: { statusLogs: { where: { note: { startsWith: "Call:" } } } } },
      items: { include: { product: { select: { images: { orderBy: { sortOrder: "asc" }, select: { url: true, alt: true } } } } } },
    },
  })
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })
  const risk = await getCustomerRiskBatch([order.shippingPhone ?? ""]).then((m) => m.get(order.shippingPhone ?? "")).catch(() => undefined)

  return NextResponse.json({
    id: order.id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    name: order.shippingName,
    phone: order.shippingPhone,
    address: [order.shippingAddress, order.shippingArea, order.shippingDistrict].filter(Boolean).join(", "),
    note: order.note,
    shippingCharge: Number(order.shippingCharge),
    total: Number(order.total),
    cod: codAmountFor(order),
    risk: risk?.riskLevel ?? null,
    calls: order._count.statusLogs,
    isExchange: order.orderType === "EXCHANGE",
    canExchange: order.orderType !== "EXCHANGE" && (order.status === "DELIVERED" || (order.status === "PARTIALLY_DELIVERED" && order.partialItemsConfirmed)),
    refundDue: order.exchangeRefundPaidAt ? 0 : Number(order.exchangeRefundAmount ?? 0),
    courier: order.delivery?.consignmentId
      ? { name: order.delivery.courier, tracking: order.delivery.trackingCode, status: order.delivery.status }
      : null,
    items: order.items.map((i) => ({
      id: i.id, productId: i.productId, variantId: i.variantId, awaitingBack: i.exchangeReturnStatus === "PENDING_PICKUP", name: i.productName, size: i.size, color: i.color, quantity: i.quantity, price: Number(i.price),
      image: variantImage(i.product?.images, i.size, i.color) ?? null,
    })),
  })
}
