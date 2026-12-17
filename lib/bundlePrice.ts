/** A bundle's shown price: the products' own prices less the bundle discount. */
export function bundlePrice(bundle: { discountPct?: unknown; items: { quantity: number; product: { price: unknown } }[] }) {
  const full = bundle.items.reduce((s, i) => s + Number(i.product.price) * i.quantity, 0)
  const pct = Number(bundle.discountPct ?? 0)
  return { full, price: Math.round(full * (1 - pct / 100)), pct }
}
