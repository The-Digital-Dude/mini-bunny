import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import LocationsClient from "./LocationsClient"

export default async function LocationsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const locations = await prisma.location.findMany({
    include: { _count: { select: { stock: true } } },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  })
  return (
    <div className="space-y-6">
      <PageHeader title="Warehouses" description="The places you keep stock, with stock counted for each." />
      <LocationsClient data={JSON.parse(JSON.stringify(locations))} />
    </div>
  )
}
