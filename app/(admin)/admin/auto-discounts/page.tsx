import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { AutoDiscountClient } from "./AutoDiscountClient"

export default async function AutoDiscountsPage() {
  const discounts = await prisma.autoDiscount.findMany({ orderBy: { createdAt: "desc" } })

  const formatted = discounts.map((d) => ({
    id: d.id,
    name: d.name,
    ruleType: d.ruleType as string,
    thresholdQty: d.thresholdQty,
    thresholdAmt: d.thresholdAmt ? Number(d.thresholdAmt) : null,
    discountPct: Number(d.discountPct),
    isActive: d.isActive,
    endsAt: d.endsAt?.toISOString() || null,
  }))

  return (
    <div>
      <PageHeader title="Automatic discounts" description="Applied at checkout without a coupon code, like buy 2 get 10% off." />
      <AutoDiscountClient data={formatted} />
    </div>
  )
}
