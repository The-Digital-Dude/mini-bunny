import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { codAmountFor } from "@/lib/codAmount"
import { getPayoutParcels, getPayouts } from "@/lib/steadfast"

export const dynamic = "force-dynamic"
const RECENT = 15

/** Match the latest Steadfast payouts to orders, and list delivered parcels not yet in one. */
export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const payouts = (await getPayouts()).slice(0, RECENT)
    const parcels: { paymentId: string; consignmentId: string; invoice: string; amount: number }[] = []
    for (const p of payouts) {
      const id = String(p.payment_id ?? p.id)
      for (const c of await getPayoutParcels(id)) {
        parcels.push({ paymentId: id, consignmentId: String(c.consignment_id ?? ""), invoice: String(c.invoice ?? ""), amount: Number(c.cod_amount) || 0 })
      }
    }
    const orders = await prisma.order.findMany({
      where: { OR: [{ delivery: { courier: { equals: "STEADFAST", mode: "insensitive" } } }, { orderNumber: { in: parcels.map((p) => p.invoice).filter(Boolean) } }] },
      include: { delivery: true },
    })
    const paidIds = new Set<string>()
    const rows = parcels.map((p) => {
      const o = orders.find((x) => x.delivery?.consignmentId === p.consignmentId) || orders.find((x) => x.orderNumber === p.invoice)
      if (!o) return { ...p, orderId: null, orderNumber: p.invoice || p.consignmentId, expected: null, state: "unknown" }
      paidIds.add(o.id)
      // what the rider had to collect, whether or not the order is already marked paid
      const expected = o.partialItemsConfirmed
        ? Number(o.partialCollectedAmount || 0)
        : codAmountFor({ ...o, paymentStatus: "UNPAID" })
      const state = Math.abs(expected - p.amount) > 1 ? "mismatch" : o.paymentStatus === "PAID" || o.partialItemsConfirmed ? "done" : "ready"
      return { ...p, orderId: o.id, orderNumber: o.orderNumber, expected, state }
    })
    const waiting = orders
      .filter((o) => ["DELIVERED", "PARTIALLY_DELIVERED"].includes(o.status) && !paidIds.has(o.id))
      .map((o) => ({ id: o.id, orderNumber: o.orderNumber, name: o.shippingName, amount: o.partialItemsConfirmed ? Number(o.partialCollectedAmount || 0) : codAmountFor({ ...o, paymentStatus: "UNPAID" }) }))
    return NextResponse.json({ rows, waiting, payouts: payouts.length })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 })
  }
}

/** Mark the orders found in a payout as paid. */
export async function POST(req: Request) {
  const { error, session } = await requireAdmin()
  if (error) return error
  const { ids } = await req.json().catch(() => ({}))
  if (!Array.isArray(ids) || !ids.length) return NextResponse.json({ error: "Nothing selected" }, { status: 400 })
  const orders = await prisma.order.findMany({ where: { id: { in: ids.map(String) }, paymentStatus: { not: "PAID" }, partialItemsConfirmed: false, status: { notIn: ["CANCELLED", "RETURNED"] } } })
  for (const o of orders) {
    await prisma.order.update({ where: { id: o.id }, data: { paymentStatus: "PAID", amountPaid: o.total } })
    await prisma.orderStatusLog.create({ data: { orderId: o.id, status: o.status, note: "Cash received in a Steadfast payout" } })
  }
  await logAudit({ actorId: session!.user.id, actorEmail: session!.user.email, actorRole: session!.user.role, action: "order.cod_reconciled", entityType: "Order", entityId: "bulk", after: { ids: orders.map((o) => o.id) } })
  return NextResponse.json({ updated: orders.length })
}
