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
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Bulk price editor</h1>
        <p className="text-sm text-muted-foreground">Raise or lower selling prices for a whole category or the whole shop. You see a preview before anything changes.</p>
      </div>
      <BulkPriceClient categories={categories} />
    </div>
  )
}
