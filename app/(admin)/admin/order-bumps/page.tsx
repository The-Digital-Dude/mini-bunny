import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import OrderBumpsClient from "./OrderBumpsClient"

export default async function OrderBumpsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")

  const [bumps, products] = await Promise.all([
    prisma.orderBump.findMany({
      include: { product: { select: { id: true, name: true, price: true, images: { take: 1 } } } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ])

  return (
    <div>
      <PageHeader title="Checkout add-ons" description="Extra products offered in one click at checkout." />
      <OrderBumpsClient data={JSON.parse(JSON.stringify(bumps))} products={JSON.parse(JSON.stringify(products))} />
    </div>
  )
}
