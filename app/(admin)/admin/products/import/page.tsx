import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import ProductImportClient from "./ProductImportClient"

export default async function ProductImportPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  return (
    <div className="space-y-6">
      <PageHeader title="Import products" description="Upload a CSV file to create many products at once. Run a test first to check for errors." />
      <ProductImportClient />
    </div>
  )
}
