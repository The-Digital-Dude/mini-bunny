import Link from "next/link"
import ManualOrderForm from "@/components/admin/ManualOrderForm"

export const dynamic = "force-dynamic"

export default function PosPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">POS · New sale</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Record any order in one place. Pick where it came from (counter, Facebook, Instagram, WhatsApp, phone) so every channel is tracked.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        <Link href="/admin/orders" className="rounded-full border bg-white px-3 py-1.5 font-semibold">All orders</Link>
        <Link href="/admin/dues" className="rounded-full border bg-white px-3 py-1.5 font-semibold">Customer dues</Link>
        <Link href="/admin/labels" className="rounded-full border bg-white px-3 py-1.5 font-semibold">Print barcode labels</Link>
        <Link href="/admin/reports/channels" className="rounded-full border bg-white px-3 py-1.5 font-semibold">Sales by channel</Link>
      </div>
      <ManualOrderForm defaultChannel="POS" />
    </div>
  )
}
