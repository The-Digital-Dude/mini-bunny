import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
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
    <div>
      <PageHeader title="Membership plans" description="Paid plans with their own discounts and perks." />
      <PendingMembers rows={rows} />
      <MembershipsClient data={JSON.parse(JSON.stringify(plans))} />
    </div>
  )
}
