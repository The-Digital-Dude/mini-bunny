import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

/** One phone number: what they bought, what came back, and your note. */
export async function GET(_req: Request, { params }: { params: Promise<{ phone: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  const phone = decodeURIComponent((await params).phone)
  const [orders, note] = await Promise.all([
    prisma.order.findMany({ where: { shippingPhone: phone }, include: { items: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.setting.findUnique({ where: { key: `customer_note:${phone}` } }),
  ])
  if (!orders.length) return NextResponse.json({ error: "No orders from this number" }, { status: 404 })
  const count = (...s: string[]) => orders.filter((o) => s.includes(o.status)).length

  return NextResponse.json({
    phone,
    name: orders[0].shippingName,
    address: [orders[0].shippingAddress, orders[0].shippingDistrict].filter(Boolean).join(", "),
    note: note?.value ?? "",
    delivered: count("DELIVERED", "PARTIALLY_DELIVERED"),
    returned: count("RETURNED"),
    cancelled: count("CANCELLED"),
    spent: orders.reduce((s, o) => s + (o.status === "DELIVERED" ? Number(o.total) : o.status === "PARTIALLY_DELIVERED" ? Number(o.partialCollectedAmount || 0) : 0), 0),
    orders: orders.map((o) => ({ id: o.id, orderNumber: o.orderNumber, status: o.status, total: Number(o.total), createdAt: o.createdAt, items: o.items.map((i) => `${i.productName} × ${i.quantity}`).join(", ") })),
  })
}
