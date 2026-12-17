import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import DuesClient from "./DuesClient"

export const dynamic = "force-dynamic"

export default async function DuesPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")

  const orders = await prisma.order.findMany({
    where: { status: { not: "CANCELLED" }, paymentStatus: { in: ["UNPAID", "PARTIAL"] }, paymentMethod: { not: "COD" } },
    orderBy: { createdAt: "desc" },
    select: { id: true, orderNumber: true, shippingName: true, shippingPhone: true, total: true, amountPaid: true, createdAt: true, channel: true },
  })

  // group by phone => one customer across channels
  const byPhone = new Map<string, { phone: string; name: string; due: number; orders: any[] }>()
  for (const o of orders) {
    const due = Number(o.total) - Number(o.amountPaid)
    if (due <= 0) continue
    const g = byPhone.get(o.shippingPhone) || { phone: o.shippingPhone, name: o.shippingName, due: 0, orders: [] }
    g.due += due
    g.orders.push({ id: o.id, orderNumber: o.orderNumber, total: Number(o.total), paid: Number(o.amountPaid), due, date: o.createdAt.toISOString(), channel: o.channel })
    byPhone.set(o.shippingPhone, g)
  }
  const customers = [...byPhone.values()].sort((a, b) => b.due - a.due)
  return <DuesClient customers={customers} />
}
