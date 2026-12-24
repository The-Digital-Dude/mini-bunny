import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import ShippingZoneClient from "./ShippingZoneClient"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function ShippingZonesPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const zones = await prisma.shippingZone.findMany({ orderBy: { sortOrder: "asc" } })
  const data = JSON.parse(JSON.stringify(zones))
  return (
    <div>
      <PageHeader title="Delivery zones" description="Delivery charges by area, matched to the customer's district at checkout." />
      <ShippingZoneClient data={data} />
    </div>
  )
}
