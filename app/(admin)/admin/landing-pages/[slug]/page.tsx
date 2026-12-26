import { notFound, redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { getLanding } from "@/lib/landingServer"
import { LANDING_PREFIX } from "@/lib/landing"
import LandingEditor from "./LandingEditor"

export const dynamic = "force-dynamic"

export default async function EditLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const { slug } = await params
  const [page, products] = await Promise.all([
    getLanding(slug),
    prisma.product.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ])
  if (!page) notFound()
  const others = (await prisma.setting.findMany({ where: { key: { startsWith: LANDING_PREFIX } }, select: { key: true } })).map((r) => r.key.slice(LANDING_PREFIX.length)).filter((s) => s !== slug)
  return (
    <div>
      <PageHeader title={page.title} description={`/l/${slug}`} backHref="/admin/landing-pages" />
      <LandingEditor slug={slug} initial={page} products={products} others={others} />
    </div>
  )
}
