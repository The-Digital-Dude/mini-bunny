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
    <div className="space-y-4 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Site content</h1>
        <p className="text-sm text-muted-foreground">Pictures and wording shown on the store.</p>
      </div>
      <ContentClient initial={values} products={products} categories={categories} />
    </div>
  )
}
