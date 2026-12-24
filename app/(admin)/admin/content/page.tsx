import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import { SECTIONS, withDefaults } from "@/lib/siteContent"
import ContentClient from "./ContentClient"

export const dynamic = "force-dynamic"

export default async function ContentPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const [rows, products, categories] = await Promise.all([
    prisma.setting.findMany({ where: { key: { startsWith: "content_" } } }),
    prisma.product.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ where: { isActive: true, parentId: null }, select: { slug: true, name: true }, orderBy: { sortOrder: "asc" } }),
  ])
  const values = Object.fromEntries(Object.keys(SECTIONS).map((k) => [k, withDefaults(k, rows.find((r) => r.key === `content_${k}`)?.value)]))
  return (
    <div>
      <PageHeader title="Site text" description="Pictures and wording shown on the shop." />
      <ContentClient initial={values} products={products} categories={categories} />
    </div>
  )
}
