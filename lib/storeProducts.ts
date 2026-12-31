import { searchProductIds } from "@/lib/searchProducts"
import { getShopOrder } from "@/lib/shopOrder"
import prisma from "@/lib/prisma"
import { getActiveFlashSaleBatch, applyFlashSaleDiscount } from "@/lib/flashSale"
import { oldPrice, serialize } from "@/lib/utils"

export async function getStoreProducts(sp: URLSearchParams) {
  const category  = sp.get("category")  || ""
  const brandId   = sp.get("brandId")   || ""
  const size      = sp.get("size")      || ""
  const color     = sp.get("color")     || ""
  const sort      = sp.get("sort")      || "newest"
  const saleOnly  = sp.get("sale")      === "true"
  const minPrice  = sp.get("minPrice")  || ""
  const maxPrice  = sp.get("maxPrice")  || ""
  const search    = sp.get("search")    || ""
  const take      = Math.min(parseInt(sp.get("take") || "12"), 100)

  let orderBy: any = { createdAt: "desc" }
  if (sort === "price-asc")  orderBy = { price: "asc" }
  if (sort === "price-desc") orderBy = { price: "desc" }

  const where: any = { isActive: true }
  if (search) {
    where.id = { in: await searchProductIds(search).catch(() => []) }
  }
  if (category) {
    const cat = await prisma.category.findUnique({
      where: { slug: category },
      include: { children: { select: { id: true } } },
    }).catch(() => null)
    if (cat) {
      if (cat.children && cat.children.length > 0) {
        where.categoryId = { in: [cat.id, ...cat.children.map((c: { id: string }) => c.id)] }
      } else {
        where.categoryId = cat.id
      }
    }
  }
  if (brandId)  where.brandId = brandId
  if (saleOnly) where.OR = [{ comparePrice: { not: null } }, { variants: { some: { comparePrice: { not: null } } } }]
  if (minPrice || maxPrice) {
    where.price = {}
    if (minPrice) where.price.gte = Number(minPrice)
    if (maxPrice) where.price.lte = Number(maxPrice)
  }
  if (size || color) {
    where.variants = { some: {} }
    if (size)  where.variants.some.size  = size
    if (color) where.variants.some.color = { equals: color, mode: "insensitive" }
  }

  const include = { category: true, images: true, variants: true, brand: true }
  // on the normal (newest) view the owner's chosen products lead
  const first = sort === "newest" && !search ? await getShopOrder() : []
  const list = async () => {
    if (!first.length) return prisma.product.findMany({ where, include, orderBy, take })
    const found = await prisma.product.findMany({ where: { AND: [where, { id: { in: first } }] }, include })
    const top = found.sort((a, b) => first.indexOf(a.id) - first.indexOf(b.id)).slice(0, take)
    const rest = await prisma.product.findMany({ where: { AND: [where, { id: { notIn: first } }] }, include, orderBy, take: take - top.length })
    return [...top, ...rest]
  }

  const [products, total] = await Promise.all([
    list().catch(() => []),
    prisma.product.count({ where }).catch(() => 0),
  ])

  const flashSaleMap = await getActiveFlashSaleBatch(
    products.map((p: any) => ({ id: p.id, categoryId: p.categoryId }))
  ).catch(() => new Map())

  const enriched = serialize(products).map((p: any) => {
    const sale = flashSaleMap.get(p.id)
    return {
      ...p,
      comparePrice: oldPrice(p),
      flashSalePrice: sale ? applyFlashSaleDiscount(Number(p.price), sale) : null,
      flashSaleLabel: sale
        ? sale.discountType === "PERCENTAGE"
          ? `${sale.discountValue}% off`
          : `৳${sale.discountValue} off`
        : null,
    }
  })

  return { products: enriched, total, hasMore: total > take }
}
