import { notFound } from "next/navigation"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { getLanding, landingProduct } from "@/lib/landingServer"
import LandingPage from "@/components/store/LandingPage"
import { approvedFor } from "@/lib/photoReviews"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const page = await getLanding((await params).slug)
  if (!page) return {}
  const hero = page.sections.find((s) => s.type === "hero")?.props
  return { title: page.title, description: hero?.sub || hero?.headline || page.title, robots: page.published === "Live" ? undefined : { index: false, follow: false } }
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await getLanding(slug)
  if (!page) notFound()
  const preview = page.published !== "Live"
  if (preview && (await requireAdmin()).error) notFound()
  const [product, bump, numbers] = await Promise.all([
    landingProduct(page.productId),
    landingProduct(page.bumpId),
    prisma.setting.findMany({ where: { key: { in: ["bkash_merchant_number", "nagad_merchant_number"] } } }),
  ])
  if (!product) notFound()
  const value = (k: string) => numbers.find((n) => n.key === k)?.value || ""
  return (
    <>
      {page.menu !== "Show" && <style>{".shop-chrome{display:none!important}main{padding-bottom:0!important}"}</style>}
      <LandingPage slug={slug} page={page} product={product} bump={bump} preview={preview} bkash={value("bkash_merchant_number")} nagad={value("nagad_merchant_number")} reviews={await approvedFor(product.id)} />
    </>
  )
}
