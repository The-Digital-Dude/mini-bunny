import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { loadHome } from "@/components/store/home/load"
import { LAYOUT_KEYS } from "@/lib/homeLayout"
import { parseDesign } from "@/lib/design"
import HomeBuilder from "./HomeBuilder"

export const dynamic = "force-dynamic"

export default async function HomeBuilderPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const [{ layout, slides }, products, categories, saved] = await Promise.all([
    loadHome("draft"),
    prisma.product.findMany({ where: { isActive: true }, select: { id: true, name: true, slug: true, images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 } }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ where: { isActive: true }, select: { slug: true, name: true, image: true }, orderBy: { name: "asc" } }),
    prisma.setting.findMany({ where: { key: { in: [...Object.values(LAYOUT_KEYS), "design"] } } }),
  ])
  const value = (key: string) => saved.find((r) => r.key === key)?.value
  const draft = value(LAYOUT_KEYS.draft)
  return (
    <div>
      <PageHeader title="Homepage builder" description="Click a section in the preview to edit it, drag to reorder, or type over a heading. Shoppers see changes only after you publish." />
      <HomeBuilder
        // show the current banners in the banner section so they can be edited here
        initial={layout.map((s) => (s.type === "banners" && !s.props.slides?.length
          ? { ...s, props: { ...s.props, slides: slides.map(({ active, ...x }) => ({ ...x, mobileImage: x.mobileImage ?? "", show: "Show" })) } }
          : s))}
        products={products.map((p) => ({ id: p.id, name: p.name, slug: p.slug, image: p.images[0]?.url ?? "" }))}
        categories={categories.map((c) => ({ ...c, image: c.image ?? "" }))}
        unpublished={!!draft && draft !== value(LAYOUT_KEYS.live)}
        design={parseDesign(value("design"))}
        canUndo={value(LAYOUT_KEYS.previous) !== undefined}
      />
    </div>
  )
}
