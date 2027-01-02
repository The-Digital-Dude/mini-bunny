import { variantImage } from "@/lib/variantImage"
import prisma from "@/lib/prisma"
import { LANDING_PREFIX, parseLanding, validSlug, type Landing } from "@/lib/landing"
import { priceItems } from "@/lib/pricing"
import { approvedFor } from "@/lib/photoReviews"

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
    variants: p.variants.map((v, n) => ({ id: v.id, label: [v.size, v.color].filter((x) => x && x !== "Default").join(" / "), size: v.size, color: v.color, stock: v.stock, price: lines[n].price, image: variantImage(p.images, v.size, v.color) ?? "" })),
  }
}
export type LandingProduct = NonNullable<Awaited<ReturnType<typeof landingProduct>>>

/** Everything a landing page shows besides its own text. Null when the product is gone. */
export async function landingData(slug: string, page: Landing) {
  const [product, bump, upsell, extras, numbers, sold] = await Promise.all([
    landingProduct(page.productId),
    landingProduct(page.bumpId),
    landingProduct(page.upsellId),
    Promise.all([...new Set(page.extras.map((x) => String(x?.productId || "")))].filter((id) => id && id !== page.productId).slice(0, 8).map(landingProduct)),
    prisma.setting.findMany({ where: { key: { in: ["bkash_merchant_number", "nagad_merchant_number"] } } }),
    // district and time only: nothing that says who bought
    page.popups === "On"
      ? prisma.order.findMany({ where: { status: { notIn: ["CANCELLED", "RETURNED"] }, createdAt: { gte: new Date(Date.now() - 14 * 86_400_000) }, items: { some: { productId: page.productId } } }, orderBy: { createdAt: "desc" }, take: 10, select: { shippingDistrict: true, createdAt: true } })
      : Promise.resolve([]),
  ])
  if (!product) return null
  const value = (k: string) => numbers.find((n) => n.key === k)?.value || ""
  return {
    slug, page, product, bump, upsell,
    extras: extras.filter((x): x is LandingProduct => !!x),
    bkash: value("bkash_merchant_number"),
    nagad: value("nagad_merchant_number"),
    reviews: await approvedFor(product.id),
    recent: sold.filter((o) => o.shippingDistrict).map((o) => ({ district: o.shippingDistrict, at: o.createdAt.toISOString() })),
  }
}
