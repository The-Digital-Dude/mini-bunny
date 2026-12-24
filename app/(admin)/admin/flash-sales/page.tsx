import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { FlashSaleClient } from "./FlashSaleClient"

export default async function FlashSalesPage() {
  const [sales, products, categories] = await Promise.all([
    prisma.flashSale.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        product: { select: { name: true } },
        category: { select: { name: true } },
      },
    }),
    prisma.product.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ])

  const formatted = sales.map((s) => ({
    id: s.id,
    name: s.name,
    discountType: s.discountType as string,
    discountValue: Number(s.discountValue),
    scope: s.scope as string,
    targetName: s.product?.name || s.category?.name || "Sitewide",
    startsAt: s.startsAt.toISOString(),
    endsAt: s.endsAt.toISOString(),
    isActive: s.isActive,
  }))

  return (
    <div>
      <PageHeader title="Flash sales" description="Time-limited discounts with a countdown. No coupon code needed." />
      <FlashSaleClient
        data={formatted}
        products={products}
        categories={categories}
      />
    </div>
  )
}
