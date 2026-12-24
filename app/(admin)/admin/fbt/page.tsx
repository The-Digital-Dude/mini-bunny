import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import FBTClient from "./FBTClient"

export const dynamic = "force-dynamic"

export default async function FBTPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")

  const [products, allPairs] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true, images: { take: 1 } },
      orderBy: { name: "asc" },
      take: 500,
    }),
    prisma.frequentlyBoughtTogether.findMany({
      include: { secondary: { select: { id: true, name: true, images: { take: 1 } } } },
      orderBy: { score: "desc" },
    }),
  ])

  return (
    <div>
      <PageHeader title="Bought together" description="Products suggested on each product page." />
      <FBTClient products={JSON.parse(JSON.stringify(products))} initialPairs={JSON.parse(JSON.stringify(allPairs))} />
    </div>
  )
}
