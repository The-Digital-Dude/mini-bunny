import { variantImage } from "@/lib/variantImage"
import { checkRateLimit } from "@/lib/rateLimit"
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown"
    if (!(await checkRateLimit(ip, "track")).allowed) {
      return NextResponse.json({ error: "Too many tries. Please wait a minute." }, { status: 429 })
    }

    const { orderNumber, phone } = await req.json()
    const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "").slice(-10)
    if (!orderNumber || digits(phone).length < 10) {
      return NextResponse.json({ error: "Order number and the phone number used on the order are required" }, { status: 400 })
    }

    const order = await prisma.order.findFirst({
      where: { orderNumber: orderNumber.trim() },
      include: {
        items: { include: { product: { include: { images: { orderBy: { sortOrder: "asc" } } } } } },
        delivery: true,
        statusLogs: { orderBy: { createdAt: "asc" } },
      },
    })

    // one answer for both cases, so order numbers cannot be probed
    if (!order || digits(order.shippingPhone) !== digits(phone)) {
      return NextResponse.json({ error: "No order found with that order number and phone" }, { status: 404 })
    }

    return NextResponse.json({
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      total: order.total,
      createdAt: order.createdAt,
      items: order.items.map((i) => ({
        productName: i.productName,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        price: i.price,
        image: variantImage(i.product.images, i.size, i.color) || null,
      })),
      delivery: order.delivery
        ? { courier: order.delivery.courier, trackingCode: order.delivery.trackingCode }
        : null,
      statusLogs: order.statusLogs.map((l) => ({ status: l.status, createdAt: l.createdAt })),
    })
  } catch (error: any) {
    console.error("track-order", error)
    return NextResponse.json({ error: "Could not look up the order" }, { status: 500 })
  }
}
