import { oldPrice } from "@/lib/utils"

export type SaleProduct = { price: number; comparePrice: number | null; variants: { id: string; price: number | null; comparePrice: number | null }[] }
export type SaleChange = { price: number; comparePrice: number | null; variants: { id: string; price: number | null; comparePrice: number | null }[] }

/**
 * What putting a product on sale (off > 0) or ending its sale (off = null) changes.
 * A second sale is worked out from the original price, so discounts never stack. Null when nothing changes.
 */
export function saleChange(p: SaleProduct, off: { mode: "PERCENT" | "FLAT"; amount: number; round: number } | null): SaleChange | null {
  const cut = (base: number) => {
    let n = off!.mode === "PERCENT" ? base * (1 - off!.amount / 100) : base - off!.amount
    if (off!.round) n = Math.round(n / off!.round) * off!.round
    return Math.max(1, Math.round(n))
  }
  // only sizes sold at the product's price say anything about the product's own original price
  const own = p.variants.filter((v) => v.price === null || v.price === p.price)
  const base = oldPrice({ ...p, variants: own }) ?? p.price
  if (off) {
    if (cut(base) >= base) return null
  } else if (oldPrice({ ...p, variants: own }) === null && !p.variants.some((v) => v.comparePrice !== null)) return null

  const variants = p.variants.flatMap((v): SaleChange["variants"] => {
    if (v.price === null) return v.comparePrice === null ? [] : [{ id: v.id, price: null, comparePrice: null }]
    const was = v.comparePrice !== null && v.comparePrice > v.price ? v.comparePrice : v.price
    return [off ? { id: v.id, price: cut(was), comparePrice: was } : { id: v.id, price: was, comparePrice: null }]
  })
  return off ? { price: cut(base), comparePrice: base, variants } : { price: base, comparePrice: null, variants }
}
