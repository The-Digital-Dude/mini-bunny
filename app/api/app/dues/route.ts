import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

/** Orders not paid in full, outside cash on delivery, biggest balance first. */
export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  const orders = await prisma.order.findMany({
    where: { status: { not: "CANCELLED" }, paymentStatus: { in: ["UNPAID", "PARTIAL"] }, paymentMethod: { not: "COD" } },
    orderBy: { createdAt: "desc" },
    select: { id: true, orderNumber: true, shippingName: true, shippingPhone: true, total: true, amountPaid: true, createdAt: true },
  })
  const rows = orders
    .map((o) => ({ id: o.id, orderNumber: o.orderNumber, name: o.shippingName, phone: o.shippingPhone, createdAt: o.createdAt, total: Number(o.total), due: Number(o.total) - Number(o.amountPaid) }))
    .filter((o) => o.due > 0)
    .sort((a, b) => b.due - a.due)
  return NextResponse.json({ rows })
}
