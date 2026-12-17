import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"

// Activate (after payment is received) or cancel a membership.
export async function PATCH(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id, status } = await req.json()
  if (!["ACTIVE", "CANCELLED"].includes(status)) return NextResponse.json({ error: "Bad status" }, { status: 400 })
  const sub = await prisma.membershipSubscription.findUnique({ where: { id }, include: { plan: true } })
  if (!sub) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const days = sub.plan.billingCycle === "YEARLY" ? 365 : 30
  await prisma.membershipSubscription.update({
    where: { id },
    data: status === "ACTIVE"
      ? { status, startedAt: new Date(), expiresAt: sub.plan.billingCycle === "LIFETIME" ? null : new Date(Date.now() + days * 86400000) }
      : { status, cancelledAt: new Date() },
  })
  return NextResponse.json({ ok: true })
}
