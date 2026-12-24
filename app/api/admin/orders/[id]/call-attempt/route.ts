import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

/** Note that the customer was phoned and did not answer. Customers never see these notes. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  const { id } = await params
  const order = await prisma.order.findUnique({ where: { id }, select: { status: true } })
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })
  await prisma.orderStatusLog.create({ data: { orderId: id, status: order.status, note: "Call: no answer" } })
  return NextResponse.json({ ok: true })
}
