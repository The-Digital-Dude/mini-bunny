import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { LANDING_PREFIX, parseLanding, refFor } from "@/lib/landing"
import LandingList from "./LandingList"

export const dynamic = "force-dynamic"

export default async function LandingPagesPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const [rows, products, views, orders] = await Promise.all([
    prisma.setting.findMany({ where: { key: { startsWith: LANDING_PREFIX } }, orderBy: { key: "asc" } }),
    prisma.product.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.funnelEvent.groupBy({ by: ["metadata"], where: { event: "lp_view" }, _count: true }),
    prisma.order.groupBy({ by: ["channelRef"], where: { channelRef: { startsWith: "lp:" }, status: { not: "CANCELLED" } }, _count: true, _sum: { total: true } }),
  ])
  const pages = rows.flatMap((r) => {
    const page = parseLanding(r.value)
    if (!page) return []
    const slug = r.key.slice(LANDING_PREFIX.length)
    const sold = orders.find((o) => o.channelRef === refFor(slug))
    return [{ slug, page, views: views.find((v) => v.metadata === slug)?._count ?? 0, orders: sold?._count ?? 0, sales: Number(sold?._sum.total ?? 0) }]
  })
  return (
    <div className="space-y-4">
      <PageHeader title="Landing pages" description="One page to sell one product, for your ads. Orders arrive in your normal Orders list." />
      <LandingList pages={pages} products={products} />
    </div>
  )
}
