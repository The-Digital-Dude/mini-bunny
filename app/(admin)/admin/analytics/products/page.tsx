import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import ProductAnalyticsClient from "./ProductAnalyticsClient"

export default async function ProductAnalyticsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  return (
    <div>
      <PageHeader title="Product performance" description="Sales, units and views for each product." />
      <ProductAnalyticsClient />
    </div>
  )
}
