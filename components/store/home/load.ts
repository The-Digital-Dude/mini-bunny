import prisma from "@/lib/prisma"
import { serialize } from "@/lib/utils"
import { getContent } from "@/lib/siteContentServer"
import { DEFAULT_HERO_SLIDES, HERO_SLIDES_KEY, parseHeroSlides } from "@/lib/heroSlides"
import { defaultLayout, LAYOUT_KEYS, parseLayout, type HomeSection } from "@/lib/homeLayout"

/** Everything the sections draw from, plus the layout (published, or the draft for the preview). */
export async function loadHome(which: "live" | "draft") {
  const [categories, rawProducts, bundles, rows, content, store] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      include: { children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
      orderBy: { sortOrder: "asc" },
    }).catch(() => []),
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: true, images: true, variants: true },
      orderBy: { createdAt: "desc" },
    }).catch(() => []),
    prisma.bundle.findMany({
      where: { isActive: true },
      include: { items: { include: { product: { select: { price: true } } } } },
      take: 6,
      orderBy: { createdAt: "desc" },
    }).catch(() => []),
    prisma.setting.findMany({ where: { key: { in: [HERO_SLIDES_KEY, LAYOUT_KEYS.draft, LAYOUT_KEYS.live] } } }).catch(() => []),
    getContent("home"),
    getContent("store"),
  ])
  // only what a product card draws; descriptions and the like stay on the server
  const products: any[] = serialize(rawProducts).map((p: any) => ({
    id: p.id, name: p.name, slug: p.slug, price: p.price, comparePrice: p.comparePrice, createdAt: p.createdAt,
    isFeatured: p.isFeatured, bundleId: p.bundleId, categoryId: p.categoryId,
    category: p.category && { name: p.category.name, slug: p.category.slug },
    images: [...p.images].sort((a: any, b: any) => a.sortOrder - b.sortOrder).slice(0, 2).map((i: any) => ({ url: i.url })),
    variants: p.variants.map((v: any) => ({ size: v.size, color: v.color, stock: v.stock })),
  }))
  const value = (key: string) => rows.find((r) => r.key === key)?.value
  const slides = value(HERO_SLIDES_KEY)

  const giftCat = categories.find((c) => /gift/i.test(c.slug))
  const giftChildren = (giftCat?.children.length ?? 0) >= 3 ? giftCat!.children.slice(0, 6) : []
  const inCategory = (slug: string) => {
    for (const root of categories) {
      const match = root.slug === slug ? root : root.children.find((c) => c.slug === slug)
      if (!match) continue
      const ids = new Set([match.id, ...(match === root ? root.children.map((c) => c.id) : [])])
      return { category: match, products: products.filter((p) => ids.has(p.categoryId)) }
    }
    return null
  }
  const picked = content.categories.map((c: any) => c.slug).filter((s: string) => categories.some((r) => r.slug === s))
  const rowSlugs = (picked.length ? picked : categories.map((c) => c.slug)).filter((s: string) => inCategory(s)?.products.length).slice(0, 5)

  const fallback = (): HomeSection[] => defaultLayout(content, rowSlugs, giftChildren.length > 0)
  const layout = (which === "draft" ? parseLayout(value(LAYOUT_KEYS.draft)) : null) ?? parseLayout(value(LAYOUT_KEYS.live)) ?? fallback()

  return {
    layout,
    categories,
    products,
    bundles,
    ages: store.ages as { code: string; label: string; note: string }[],
    giftChildren,
    inCategory,
    slides: (slides ? parseHeroSlides(slides) : DEFAULT_HERO_SLIDES).filter((s) => s.active),
  }
}

export type HomeData = Awaited<ReturnType<typeof loadHome>>
