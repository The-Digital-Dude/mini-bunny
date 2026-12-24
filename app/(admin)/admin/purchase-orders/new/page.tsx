import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import NewPurchaseOrderForm from "@/components/admin/NewPurchaseOrderForm"

export default async function NewPurchaseOrderPage() {
  const suppliers = await prisma.supplier.findMany({ orderBy: { name: "asc" } })

  return (
    <div className="space-y-6">
      <PageHeader title="New purchase order" description="Record stock you are buying from a supplier." backHref="/admin/purchase-orders" />
      <NewPurchaseOrderForm suppliers={suppliers.map((s) => ({ id: s.id, name: s.name }))} />
    </div>
  )
}
