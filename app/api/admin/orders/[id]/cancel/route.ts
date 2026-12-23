import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { cancelOrder, OrderError, tellCustomer } from "@/lib/orderAdmin"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const { reason, notify } = await req.json()
    const why = String(reason || "").trim().slice(0, 300)
    const order = await cancelOrder(id, why)
    const waLink = notify
      ? tellCustomer(order, "CANCELLED", `your order ${order.orderNumber} has been cancelled.${why ? ` Reason: ${why}` : ""}`)
      : null
    return NextResponse.json({ ok: true, waLink })
  } catch (e: any) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 })
    console.error("Order cancel error", e)
    return NextResponse.json({ error: "Could not cancel the order" }, { status: 500 })
  }
}
