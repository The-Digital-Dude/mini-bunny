import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { loadHome } from "@/components/store/home/load"
import { LAYOUT_KEYS, SECTION_TYPES } from "@/lib/homeLayout"

export const dynamic = "force-dynamic"

/** The homepage draft and the form for each kind of section, for the app's editor. */
export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  const [{ layout, slides }, categories, saved] = await Promise.all([
    loadHome("draft"),
    prisma.category.findMany({ where: { isActive: true }, select: { slug: true, name: true }, orderBy: { name: "asc" } }),
    prisma.setting.findMany({ where: { key: { in: Object.values(LAYOUT_KEYS) } } }),
  ])
  const value = (key: string) => saved.find((r) => r.key === key)?.value
  const draft = value(LAYOUT_KEYS.draft)
  // show the current banners in the banner section so they can be edited, as the website's builder does
  const sections = layout.map((s) => (s.type === "banners" && !s.props.slides?.length
    ? { ...s, props: { ...s.props, slides: slides.map(({ active, ...x }) => ({ ...x, mobileImage: x.mobileImage ?? "", show: "Show" })) } }
    : s))
  const ids = sections.flatMap((s) => (s.type === "products" || s.type === "picks" ? (s.props.items ?? []).map((i: any) => i.productId) : [])).filter(Boolean)
  const products = ids.length ? await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }) : []
  return NextResponse.json({
    sections, types: SECTION_TYPES, categories,
    productNames: Object.fromEntries(products.map((p) => [p.id, p.name])),
    unpublished: !!draft && draft !== value(LAYOUT_KEYS.live),
    canUndo: value(LAYOUT_KEYS.previous) !== undefined,
  })
}
