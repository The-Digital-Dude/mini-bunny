/**
 * One price rule for every screen. A size uses the product's sale and regular price
 * unless it has its own (stored on the size). The product's price is always one that a
 * size really sells at, so lists, ads and the product page agree.
 */
type Money = number | null
export type Priced = { price: number; comparePrice: Money }
export type Size = { id: string; price: Money; comparePrice: Money }

const same = (values: unknown[]) => values.every((v) => v === values[0])

/** `before` is the product's old prices when the product itself was just edited. */
export function settle(product: Priced, sizes: Size[], before?: Priced): { product: Priced; sizes: Size[] } {
  let { price, comparePrice } = product
  let out = sizes.map((s) => ({ ...s }))

  if (before && out.length) {
    const oneGroup = same(out.map((s) => s.price ?? before.price))
    // sizes that matched the old price follow the new one
    if (price !== before.price) out = out.map((s) => (oneGroup || s.price === before.price ? { ...s, price: null } : s))
    if (comparePrice !== before.comparePrice) out = out.map((s) => (oneGroup || s.comparePrice === before.comparePrice ? { ...s, comparePrice: null } : s))
  }

  // no size sells at the product's price: the product takes the lowest size price
  if (out.length && !out.some((s) => (s.price ?? price) === price)) {
    const lowest = out.reduce((a, b) => (b.price! < a.price! ? b : a))
    price = lowest.price!
    comparePrice = lowest.comparePrice
  }

  // a regular price every size at this price agrees on belongs to the product
  const base = out.filter((s) => s.price === null || s.price === price)
  if (base.length && base[0].comparePrice !== null && same(base.map((s) => s.comparePrice))) comparePrice = base[0].comparePrice
  if (comparePrice !== null && comparePrice <= price) comparePrice = null

  out = out.map((s) => {
    const own = s.price === price ? null : s.price
    const was = s.comparePrice !== null && (s.comparePrice <= (own ?? price) || (own === null && s.comparePrice === comparePrice)) ? null : s.comparePrice
    return { id: s.id, price: own, comparePrice: was }
  })
  return { product: { price, comparePrice }, sizes: out }
}

const num = (x: unknown): Money => (x === null || x === undefined || Number(x) <= 0 ? null : Number(x))

/** Reads a product's prices, applies the rule and saves only what differs. */
export async function settlePrices(db: any, productId: string, before?: { price: unknown; comparePrice: unknown }) {
  const row = await db.product.findUnique({
    where: { id: productId },
    select: { price: true, comparePrice: true, variants: { select: { id: true, price: true, comparePrice: true } } },
  })
  if (!row) return
  const product = { price: Number(row.price), comparePrice: num(row.comparePrice) }
  const sizes: Size[] = row.variants.map((v: any) => ({ id: v.id, price: num(v.price), comparePrice: num(v.comparePrice) }))
  const next = settle(product, sizes, before && { price: Number(before.price), comparePrice: num(before.comparePrice) })
  if (next.product.price !== product.price || next.product.comparePrice !== product.comparePrice) {
    await db.product.update({ where: { id: productId }, data: next.product })
  }
  for (const [i, s] of next.sizes.entries()) {
    if (s.price !== sizes[i].price || s.comparePrice !== sizes[i].comparePrice) {
      await db.productVariant.update({ where: { id: s.id }, data: { price: s.price, comparePrice: s.comparePrice } })
    }
  }
}
