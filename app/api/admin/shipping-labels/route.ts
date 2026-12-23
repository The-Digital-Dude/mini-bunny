import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"

export async function GET(req: NextRequest) {
  const session = await requireAdmin()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orderId = req.nextUrl.searchParams.get("orderId")
  const labels = await prisma.shippingLabel.findMany({
    where: orderId ? { orderId } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
  })
  return NextResponse.json(labels)
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const body = await req.json()

  const order = await prisma.order.findUnique({
    where: { id: body.orderId },
    })
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })

  // Steadfast and Carrybee parcels are booked first, through /api/courier/*
  const delivery = await prisma.delivery.findUnique({ where: { orderId: order.id } })
  const consignmentId = delivery && delivery.courier.toUpperCase() === body.courier ? delivery.consignmentId : null

  const label = await prisma.shippingLabel.upsert({
    where: { orderId: body.orderId },
    create: {
      orderId: body.orderId,
      courier: body.courier,
      consignmentId,
      status: consignmentId ? "SUBMITTED" : "PENDING",
    },
    update: {
      courier: body.courier,
      consignmentId,
      status: consignmentId ? "SUBMITTED" : "PENDING",
    },
  })

  return NextResponse.json(label)
}
