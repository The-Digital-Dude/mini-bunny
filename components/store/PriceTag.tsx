"use client"

import { useEffect, useState } from "react"

/** The product page price; follows the option picked in VariantSelector. */
export default function PriceTag({ price, sale }: { price: number; sale?: { discountType: string; discountValue: number } | null }) {
  const [base, setBase] = useState(price)
  useEffect(() => {
    const on = (e: Event) => setBase((e as CustomEvent).detail.price)
    window.addEventListener("variant-select", on)
    return () => window.removeEventListener("variant-select", on)
  }, [])
  const off = !sale ? 0 : sale.discountType === "PERCENTAGE" ? Math.round((base * sale.discountValue) / 100) : sale.discountValue
  return (
    <span className="font-mono text-3xl font-extrabold text-[var(--c-navy,#0D4478)] bg-[var(--c-line,#D4ECFD)] px-3 py-1.5 rounded-xl">
      ৳{Math.max(0, base - off).toLocaleString()}
    </span>
  )
}
