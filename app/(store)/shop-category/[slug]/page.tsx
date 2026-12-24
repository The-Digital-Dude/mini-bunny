// /shop?category=x is served from here (see next.config.mjs), so each category has its own
// search title while the page stays cached. The content is the normal shop page.
import type { Metadata } from "next"
import prisma from "@/lib/prisma"
import ShopPage from "../../shop/page"

export const revalidate = 300
export const generateStaticParams = () => []

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const category = await prisma.category.findFirst({ where: { slug, isActive: true }, select: { name: true, description: true } }).catch(() => null)
  if (!category) return {}
  const name = category.name.trim()
  const title = `${name} Price in Bangladesh`.length <= 47 ? `${name} Price in Bangladesh` : name
  const own = category.description?.trim()
  const description = own && own.length >= 70 ? own.slice(0, 160) : `Shop ${name} for babies and kids at Mini Bunny. See today's prices and order online anywhere in Bangladesh with cash on delivery.`
  const url = `/shop?category=${slug}`
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } }
}

export default ShopPage
