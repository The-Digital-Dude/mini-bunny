import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import PriceRulesClient from "./PriceRulesClient"

export default async function PriceRulesPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const rules = await prisma.priceRule.findMany({
    include: { product: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  })
  return (
    <div>
      <PageHeader title="Price rules" description="Discounts by customer tag or quantity, applied at checkout." />
      <PriceRulesClient data={JSON.parse(JSON.stringify(rules))} />
    </div>
  )
}
