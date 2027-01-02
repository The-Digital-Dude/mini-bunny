"use client"

import { useEffect, useState } from "react"

/** The product page price and crossed-out price; both follow the option picked in VariantSelector. */
export default function PriceTag({ price, was, sale }: { price: number; was?: number | null; sale?: { discountType: string; discountValue: number } | null }) {
  const [shown, setShown] = useState({ price, was: was ?? null })
  useEffect(() => {
    const on = (e: Event) => setShown((e as CustomEvent).detail)
    window.addEventListener("variant-select", on)
    return () => window.removeEventListener("variant-select", on)
  }, [])
  const off = !sale ? 0 : sale.discountType === "PERCENTAGE" ? Math.round((shown.price * sale.discountValue) / 100) : sale.discountValue
  const now = Math.max(0, shown.price - off)
  const before = shown.was ?? shown.price
  return (
    <>
      <span className="font-mono text-3xl font-extrabold text-[var(--c-navy,#0D4478)] bg-[var(--c-line,#D4ECFD)] px-3 py-1.5 rounded-xl">
        ৳{now.toLocaleString()}
      </span>
      {before > now && <span className="font-mono text-lg text-bunny-text-muted line-through">৳{before.toLocaleString()}</span>}
      {!sale && before > now && (
        <span className="bg-bunny-error/10 text-bunny-error px-2 py-1 text-xs font-bold rounded uppercase tracking-widest">Save {Math.round((1 - now / before) * 100)}%</span>
      )}
    </>
  )
}
