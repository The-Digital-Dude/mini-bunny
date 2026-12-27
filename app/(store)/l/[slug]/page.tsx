import { notFound } from "next/navigation"
import { requireAdmin } from "@/lib/adminAuth"
import { forAd } from "@/lib/landing"
import { getLanding, landingData } from "@/lib/landingServer"
import { FONT_FAMILIES } from "@/lib/designFonts"
import LandingPage from "@/components/store/LandingPage"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const page = await getLanding((await params).slug)
  if (!page) return {}
  const hero = page.sections.find((s) => s.type === "hero")?.props
  return { title: page.title, description: hero?.sub || hero?.headline || page.title, robots: page.published === "Live" ? undefined : { index: false, follow: false } }
}

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params
  const saved = await getLanding(slug)
  if (!saved) notFound()
  const preview = saved.published !== "Live"
  if (preview && (await requireAdmin()).error) notFound()
  const query = await searchParams
  const data = await landingData(slug, forAd(saved, [query.utm_campaign, query.utm_content]))
  if (!data) notFound()
  return (
    <>
      {saved.menu !== "Show" && <style>{".shop-chrome{display:none!important}main{padding-bottom:0!important}"}</style>}
      <LandingPage {...data} fonts={FONT_FAMILIES} preview={preview} />
    </>
  )
}
