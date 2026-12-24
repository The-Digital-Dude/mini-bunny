import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { loadHome } from "@/components/store/home/load"
import { LAYOUT_KEYS } from "@/lib/homeLayout"
import HomeBuilder from "./HomeBuilder"

export const dynamic = "force-dynamic"

export default async function HomeBuilderPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const [{ layout }, products, categories, saved] = await Promise.all([
    loadHome("draft"),
    prisma.product.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ where: { isActive: true }, select: { slug: true, name: true }, orderBy: { name: "asc" } }),
    prisma.setting.findMany({ where: { key: { in: Object.values(LAYOUT_KEYS) } } }),
  ])
  const value = (key: string) => saved.find((r) => r.key === key)?.value
  const draft = value(LAYOUT_KEYS.draft)
  return (
    <div>
      <PageHeader title="Homepage builder" description="Arrange your homepage. Shoppers see changes only after you publish." />
      <HomeBuilder
        initial={layout}
        products={products}
        categories={categories}
        unpublished={!!draft && draft !== value(LAYOUT_KEYS.live)}
        canUndo={value(LAYOUT_KEYS.previous) !== undefined}
      />
    </div>
  )
}
