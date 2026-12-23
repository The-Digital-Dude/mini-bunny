import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { createPickupRequest, createReturnRequest, getPayoutParcels, getPayouts, getReturnRequests, getSteadfastBalance } from "@/lib/steadfast"

export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const payment = new URL(req.url).searchParams.get("payment")
    if (payment) return NextResponse.json({ parcels: await getPayoutParcels(payment) })
    const [balance, payouts, returns] = await Promise.allSettled([getSteadfastBalance(), getPayouts(), getReturnRequests()])
    const failed = [balance, payouts, returns].find((r) => r.status === "rejected") as PromiseRejectedResult | undefined
    return NextResponse.json({
      balance: balance.status === "fulfilled" ? balance.value.current_balance : null,
      payouts: payouts.status === "fulfilled" ? payouts.value : [],
      returns: returns.status === "fulfilled" ? returns.value : [],
      problem: failed?.reason?.message || null,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 })
  }
}

export async function POST(req: Request) {
  const { error, session } = await requireAdmin()
  if (error) return error
  const body = await req.json().catch(() => ({}))
  const text = (v: unknown, max: number) => String(v || "").trim().slice(0, max)
  try {
    if (body.action === "pickup") {
      if (!text(body.address, 490)) return NextResponse.json({ error: "Enter the pickup address" }, { status: 400 })
      await createPickupRequest(text(body.address, 490), text(body.note, 480), text(body.phone, 20))
    } else if (body.action === "return") {
      if (!text(body.consignmentId, 40)) return NextResponse.json({ error: "Enter the consignment ID" }, { status: 400 })
      await createReturnRequest(text(body.consignmentId, 40), text(body.reason, 480) || "Customer return")
    } else return NextResponse.json({ error: "Unknown action" }, { status: 400 })
    await logAudit({ actorId: session!.user.id, actorEmail: session!.user.email, actorRole: session!.user.role, action: `courier.${body.action}_requested`, entityType: "Courier", entityId: "steadfast", after: body })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 })
  }
}
