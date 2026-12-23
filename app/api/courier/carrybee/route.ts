import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin, requireOrderStaff } from "@/lib/adminAuth"
import { carrybeeRequest, carrybeeStores } from "@/lib/carrybee"
import { applyCarrybeeStatus } from "@/lib/courierStatus"
import { codAmountFor } from "@/lib/codAmount"
import { getIntegration } from "@/lib/integrations"

// Book a parcel for an order
export async function POST(req: NextRequest) {
  const { error } = await requireOrderStaff()
  if (error) return error
  try {
    const { orderId } = await req.json()
    const order = await prisma.order.findUnique({ where: { id: String(orderId ?? "") }, include: { items: true, delivery: true } })
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })
    if (order.delivery?.consignmentId) return NextResponse.json({ error: "This order is already booked with a courier" }, { status: 409 })
    if (["CANCELLED", "DELIVERED", "RETURNED"].includes(order.status)) {
      return NextResponse.json({ error: `This order is ${order.status.toLowerCase()}` }, { status: 409 })
    }
    const storeId = await getIntegration("carrybee_store_id")
    if (!storeId) return NextResponse.json({ error: "Set the Carrybee store ID in Settings → Delivery & Tax" }, { status: 400 })

    const address = [order.shippingAddress, order.shippingArea, order.shippingDistrict, order.shippingDivision].filter(Boolean).join(", ")
    const location = await carrybeeRequest("/api/v2/address-details", { query: address.padEnd(10, " ") }).catch(() => null)
    const data = await carrybeeRequest("/api/v2/orders", {
      store_id: storeId,
      merchant_order_id: order.orderNumber,
      delivery_type: 1,
      product_type: 1,
      recipient_name: order.shippingName,
      recipient_phone: order.shippingPhone,
      recipient_address: address.slice(0, 200),
      ...(location?.city_id ? { city_id: location.city_id, zone_id: location.zone_id } : {}),
      item_weight: 500,
      ...(order.orderType === "EXCHANGE" ? { is_exchange: true } : {}),
      item_quantity: Math.min(200, order.items.reduce((n, i) => n + i.quantity, 0) || 1),
      collectable_amount: codAmountFor(order),
      product_description: order.items.map((i) => i.productName).join(", ").slice(0, 250),
    })
    const consignmentId = data?.order?.consignment_id
    if (!consignmentId) return NextResponse.json({ error: "Carrybee did not return a consignment ID" }, { status: 502 })

    const delivery = { courier: "CARRYBEE", consignmentId, trackingCode: consignmentId, status: "PENDING", charge: Number(data.order.delivery_fee) || 0 }
    await prisma.delivery.upsert({ where: { orderId: order.id }, create: { orderId: order.id, ...delivery }, update: delivery })
    if (order.status === "PENDING" || order.status === "CONFIRMED") {
      await prisma.order.update({ where: { id: order.id }, data: { status: "PROCESSING" } })
    }
    return NextResponse.json({ success: true, consignmentId })
  } catch (e: any) {
    console.error("carrybee booking", e)
    return NextResponse.json({ error: e.message || "Booking failed" }, { status: 502 })
  }
}

// ?stores=1 lists pickup stores, ?consignmentId= refreshes a parcel's status
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    if (req.nextUrl.searchParams.has("stores")) return NextResponse.json({ stores: await carrybeeStores() })
    const consignmentId = req.nextUrl.searchParams.get("consignmentId")
    if (!consignmentId) return NextResponse.json({ error: "consignmentId is required" }, { status: 400 })
    const delivery = await prisma.delivery.findFirst({ where: { consignmentId, courier: "CARRYBEE" } })
    if (!delivery) return NextResponse.json({ error: "Parcel not found" }, { status: 404 })
    const details = await carrybeeRequest(`/api/v2/orders/${encodeURIComponent(consignmentId)}/details`)
    const result = await applyCarrybeeStatus(delivery.orderId, String(details?.transfer_status || ""))
    return NextResponse.json({ status: details?.transfer_status, orderStatus: result?.orderStatus })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Carrybee request failed" }, { status: 502 })
  }
}
