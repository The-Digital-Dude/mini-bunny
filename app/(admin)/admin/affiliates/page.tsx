import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import AffiliatesClient from "./AffiliatesClient"

export default async function AffiliatesPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const affiliates = await prisma.affiliate.findMany({
    include: { _count: { select: { clicks: true, conversions: true } } },
    orderBy: { createdAt: "desc" },
  })
  return (
    <div>
      <PageHeader title="Referrals" description="People who send you customers. Share links like minibunny.com?ref=CODE." />
      <AffiliatesClient data={JSON.parse(JSON.stringify(affiliates))} />
    </div>
  )
}
