import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import ReturnsClient from "./ReturnsClient"

export default async function ReturnsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")

  const returns = await prisma.returnRequest.findMany({
    include: {
      order: { select: { orderNumber: true, shippingName: true, shippingPhone: true } },
      items: { include: { orderItem: { select: { productName: true, size: true, color: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 2000,
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Returns" description="Review and answer customer return requests." />
      <ReturnsClient data={JSON.parse(JSON.stringify(returns))} />
    </div>
  )
}
