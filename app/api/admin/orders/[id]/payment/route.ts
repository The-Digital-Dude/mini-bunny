import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"

// Record a payment against an order that still has a balance due (baki).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const { amount, method, note } = await req.json()
    const pay = Number(amount)
    if (!Number.isFinite(pay) || pay <= 0) return NextResponse.json({ error: "Enter a valid amount" }, { status: 400 })

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id } })
      if (!order) throw new Error("Order not found")
      const total = Number(order.total)
      const paidBefore = Number(order.amountPaid)
      const due = total - paidBefore
      if (due <= 0) throw new Error("This order has no balance due")
      if (pay > due) throw new Error(`Amount is more than the due balance (৳${due.toLocaleString()})`)
      const paidAfter = paidBefore + pay
      await tx.order.update({
        where: { id },
        data: { amountPaid: paidAfter, paymentStatus: paidAfter >= total ? "PAID" : "PARTIAL" },
      })
      await tx.orderStatusLog.create({
        data: { orderId: id, status: order.status, note: `Payment received ৳${pay.toLocaleString()} via ${method || "CASH"}${note ? ` — ${note}` : ""}` },
      })
      return { orderNumber: order.orderNumber, paidBefore, paidAfter, total }
    })

    await logAudit({ action: "ORDER_PAYMENT_RECORDED", entityType: "Order", entityId: id, before: { amountPaid: result.paidBefore }, after: { amountPaid: result.paidAfter, method } })
    return NextResponse.json({ ok: true, due: result.total - result.paidAfter })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed" }, { status: 400 })
  }
}
