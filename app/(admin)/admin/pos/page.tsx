import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { buttonClass } from "@/components/admin/ui/Button"
import Link from "next/link"
import ManualOrderForm from "@/components/admin/ManualOrderForm"

export const dynamic = "force-dynamic"

export default function PosPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="New sale" description="Record any order in one place. Pick where it came from (counter, Facebook, Instagram, WhatsApp, phone) so every channel is tracked." />
      <div className="flex flex-wrap gap-2 text-xs">
        <Link href="/admin/orders" className={buttonClass("secondary", "sm")}>All orders</Link>
        <Link href="/admin/dues" className={buttonClass("secondary", "sm")}>Customer dues</Link>
        <Link href="/admin/labels" className={buttonClass("secondary", "sm")}>Print barcode labels</Link>
        <Link href="/admin/reports/channels" className={buttonClass("secondary", "sm")}>Sales by channel</Link>
      </div>
      <ManualOrderForm defaultChannel="POS" />
    </div>
  )
}
