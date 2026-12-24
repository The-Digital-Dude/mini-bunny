import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { CategoryClient } from "./CategoryClient"

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      parent: { select: { id: true, name: true } },
      children: { select: { id: true, name: true, slug: true }, orderBy: { sortOrder: "asc" } },
      attributeConfig: true,
      _count: { select: { products: true } }
    },
  })

  const formatted = categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description || "",
    image: c.image || "",
    parentId: c.parentId,
    parentName: c.parent?.name || null,
    children: c.children || [],
    isActive: c.isActive,
    showOnNavbar: c.showOnNavbar,
    showOnHomepage: c.showOnHomepage,
    sortOrder: c.sortOrder,
    productCount: c._count.products,
  }))

  return (
    <div className="space-y-4">
      <PageHeader title="Categories" description="Choose where each category appears: menu, homepage, or both." />
      <CategoryClient data={formatted} />
    </div>
  )
}
