import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import BulkPriceClient from "./BulkPriceClient"

export const dynamic = "force-dynamic"

export default async function BulkPricesPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } })
  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="Bulk prices" description="Raise or lower selling prices for a category or the whole shop. You see a preview before anything changes." />
      <BulkPriceClient categories={categories} />
    </div>
  )
}
