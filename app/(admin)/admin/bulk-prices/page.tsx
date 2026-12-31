import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import BulkPriceClient from "./BulkPriceClient"
import SaleCard from "./SaleCard"
import { oldPrice } from "@/lib/utils"

export const dynamic = "force-dynamic"

export default async function BulkPricesPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } })
  const products = (await prisma.product.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, price: true, comparePrice: true, variants: { select: { comparePrice: true } } } }))
    .map((p) => ({ id: p.id, name: p.name, price: Number(p.price), onSale: oldPrice(p) !== null }))
  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="Bulk prices" description="Run a sale, or raise and lower selling prices. You see a preview before anything changes." />
      <SaleCard categories={categories} products={products} />
      <h2 className="font-heading text-lg font-bold">Change prices permanently</h2>
      <BulkPriceClient categories={categories} />
    </div>
  )
}
