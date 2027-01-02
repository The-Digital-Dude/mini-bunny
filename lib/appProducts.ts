import { variantImage } from "@/lib/variantImage"
import type { Prisma, PrismaClient } from "@prisma/client"

/** A product as the app sees it. Fields are listed by hand so cost prices never leave the server. */
export async function listProducts(db: PrismaClient, where: Prisma.ProductWhereInput, paging: { skip?: number; take?: number } = {}) {
  const rows = await db.product.findMany({
    where,
    ...paging,
    orderBy: { createdAt: "desc" },
    select: {
      id: true, name: true, price: true, comparePrice: true, isActive: true,
      category: { select: { name: true } },
      images: { select: { url: true, alt: true }, orderBy: { sortOrder: "asc" } },
      variants: { select: { id: true, size: true, color: true, stock: true, price: true, sku: true }, orderBy: { sku: "asc" } },
    },
  })
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    price: Number(p.price),
    comparePrice: p.comparePrice === null ? null : Number(p.comparePrice),
    isActive: p.isActive,
    category: p.category?.name ?? "",
    images: p.images.map((i) => i.url),
    variants: p.variants.map((v) => ({ id: v.id, size: v.size, color: v.color ?? "", sku: v.sku ?? "", stock: v.stock, price: Number(v.price ?? p.price), image: variantImage(p.images, v.size, v.color) })),
  }))
}
