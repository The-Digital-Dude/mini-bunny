import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import ManualOrderForm from "@/components/admin/ManualOrderForm"

export default function NewOrderPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="New order" description="Create an order for a customer who ordered by phone, Messenger or WhatsApp." backHref="/admin/orders" />
      <ManualOrderForm />
    </div>
  )
}
