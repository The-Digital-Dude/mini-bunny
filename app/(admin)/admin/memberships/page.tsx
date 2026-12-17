import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import MembershipsClient from "./MembershipsClient"
import PendingMembers from "./PendingMembers"

export default async function MembershipsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const plans = await prisma.membershipPlan.findMany({
    include: { _count: { select: { subscriptions: true } } },
    orderBy: { sortOrder: "asc" },
  })
  const pending = await prisma.membershipSubscription.findMany({ where: { status: "PENDING" }, include: { plan: true }, orderBy: { createdAt: "asc" } })
  const users = await prisma.user.findMany({ where: { id: { in: pending.map((p) => p.userId) } }, select: { id: true, name: true, email: true, phone: true } })
  const rows = pending.map((p) => {
    const u = users.find((x) => x.id === p.userId)
    return { id: p.id, name: [u?.name, u?.phone, u?.email].filter(Boolean).join(" · "), plan: p.plan.name, price: Number(p.plan.price) }
  })
  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Membership Plans</h1>
        <p className="text-sm text-muted-foreground mt-1">Create tiered membership plans with exclusive discounts and perks.</p>
      </div>
      <PendingMembers rows={rows} />
      <MembershipsClient data={JSON.parse(JSON.stringify(plans))} />
    </div>
  )
}
