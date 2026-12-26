import prisma from "@/lib/prisma"
import { LANDING_PREFIX, parseLanding, validSlug } from "@/lib/landing"
import { priceItems } from "@/lib/pricing"

export async function getLanding(slug: string) {
  if (!validSlug(slug)) return null
  const row = await prisma.setting.findUnique({ where: { key: LANDING_PREFIX + slug } })
  return row ? parseLanding(row.value) : null
}

/** A product as the order form needs it, with today's prices (flash sales included). */
export async function landingProduct(id: string) {
  if (!id) return null
  const p = await prisma.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } }, variants: true } })
  if (!p || !p.isActive || !p.variants.length) return null
  const { lines } = await priceItems(p.variants.map((v) => ({ variantId: v.id, productId: p.id, quantity: 1 })) as any)
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    images: p.images.map((i) => i.url),
    variants: p.variants.map((v, n) => ({ id: v.id, label: [v.size, v.color].filter((x) => x && x !== "Default").join(" / "), size: v.size, color: v.color, stock: v.stock, price: lines[n].price })),
  }
}
export type LandingProduct = NonNullable<Awaited<ReturnType<typeof landingProduct>>>
