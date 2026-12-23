import prisma from "@/lib/prisma"

/** Items to order so that stock covers the next `cover` days, from recent sales. Soonest to run out first. */
export async function reorderRows(lookback: number, cover: number) {
  const since = new Date(Date.now() - lookback * 86400000)
  const [sold, variants] = await Promise.all([
    prisma.orderItem.groupBy({
      by: ["variantId"],
      where: { order: { createdAt: { gte: since }, status: { notIn: ["CANCELLED", "RETURNED"] } } },
      _sum: { quantity: true },
    }),
    prisma.productVariant.findMany({
      where: { product: { isActive: true } },
      select: {
        id: true, sku: true, size: true, color: true, stock: true, costPrice: true, productId: true,
        product: { select: { name: true } },
      },
    }),
  ])
  const soldBy = new Map(sold.map((s) => [s.variantId as string, s._sum?.quantity || 0]))

  return variants
    .map((v) => {
      const units = soldBy.get(v.id) || 0
      const perDay = units / lookback
      const daysLeft = perDay > 0 ? v.stock / perDay : null
      const suggested = perDay > 0 ? Math.max(0, Math.ceil(perDay * cover) - v.stock) : 0
      const cost = Number(v.costPrice || 0)
      return { v, units, perDay, daysLeft, suggested, cost, estCost: suggested * cost }
    })
    // only items that sold and need more stock, or that are sold out
    .filter((r) => r.suggested > 0)
    .sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity))
}
