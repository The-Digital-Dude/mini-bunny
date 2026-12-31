import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { getShopOrder } from "@/lib/shopOrder"
import ShopOrderClient from "./ShopOrderClient"

export const dynamic = "force-dynamic"

export default async function ShopOrderPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const [ids, products] = await Promise.all([
    getShopOrder(),
    prisma.product.findMany({ where: { isActive: true }, select: { id: true, name: true, images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 } }, orderBy: { name: "asc" } }),
  ])
  return (
    <div>
      <PageHeader title="Shop page order" description="The products you put here show first on the shop and category pages, in this order. Everything else follows, newest first." />
      <ShopOrderClient initial={ids} products={products.map((p) => ({ id: p.id, name: p.name, image: p.images[0]?.url ?? "" }))} />
    </div>
  )
}
