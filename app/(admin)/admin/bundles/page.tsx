import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import BundlesClient from "./BundlesClient"

export default async function BundlesPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")

  const [bundles, products] = await Promise.all([
    prisma.bundle.findMany({
      include: { items: { include: { product: { include: { images: { take: 1 } } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: { id: true, name: true, price: true, images: { take: 1, select: { url: true } } },
      orderBy: { name: "asc" },
    }),
  ])

  return (
    <div>
      <PageHeader title="Bundles" description="Sell products together as one set, fixed or picked by the customer." />
      <BundlesClient data={JSON.parse(JSON.stringify(bundles))} products={JSON.parse(JSON.stringify(products))} />
    </div>
  )
}
