import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import BrandsClient from "./BrandsClient"

export default async function BrandsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const brands = await prisma.brand.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  })
  return (
    <div className="space-y-6">
      <PageHeader title="Brands" description="Assign a brand to products for brand pages and filtering." />
      <BrandsClient data={JSON.parse(JSON.stringify(brands))} />
    </div>
  )
}
