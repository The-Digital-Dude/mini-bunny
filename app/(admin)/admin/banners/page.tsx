import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import { DEFAULT_HERO_SLIDES, HERO_SLIDES_KEY, parseHeroSlides } from "@/lib/heroSlides"
import BannersClient from "./BannersClient"

export const dynamic = "force-dynamic"

export default async function BannersPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const row = await prisma.setting.findUnique({ where: { key: HERO_SLIDES_KEY } })
  return (
    <div>
      <PageHeader title="Homepage banners" description="Slides at the top of the homepage. Use wide 16:9 images; a square phone image is optional." />
      <BannersClient initial={row ? parseHeroSlides(row.value) : DEFAULT_HERO_SLIDES} />
    </div>
  )
}
