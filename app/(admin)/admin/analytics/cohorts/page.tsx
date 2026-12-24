import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import CohortClient from "./CohortClient"

export default async function CohortPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  return (
    <div>
      <PageHeader title="Customer groups" description="How much each customer has spent and when they last ordered." />
      <CohortClient />
    </div>
  )
}
