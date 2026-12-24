import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import CollectionsClient from "./CollectionsClient"

export default async function SmartCollectionsPage() {
  const collections = await prisma.smartCollection.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Collections" description="Groups of products filled automatically by rules." />
      <CollectionsClient collections={collections as any} />
    </div>
  )
}
