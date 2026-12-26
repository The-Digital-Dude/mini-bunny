"use client"

import { useState } from "react"
import Image from "next/image"
import { toast } from "sonner"
import { useCartStore } from "@/store/useCartStore"

type Product = { id: string; name: string; slug: string; price: number; image: string; variants: { id: string; size: string; color: string }[] }

// Choices and discount come from Admin → Site Content → Gifts & hampers.
export default function HamperBuilder({ title, discountPct, steps }: { title: string; discountPct: number; steps: { name: string; products: Product[] }[] }) {
  const addItem = useCartStore((s) => s.addItem)
  const [picked, setPicked] = useState<string[]>(steps.map((s) => `${s.products[0].id}:${s.products[0].variants[0].id}`))

  const chosen = steps.map((step, i) => {
    const [productId, variantId] = (picked[i] ?? "").split(":")
    const product = step.products.find((p) => p.id === productId) ?? step.products[0]
    return { product, variant: product.variants.find((v) => v.id === variantId) ?? product.variants[0] }
  })
  const full = chosen.reduce((s, c) => s + c.product.price, 0)
  const price = chosen.reduce((s, c) => s + Math.round(c.product.price * (1 - discountPct / 100)), 0)

  function add() {
    for (const { product, variant } of chosen) {
      addItem({
        id: `${variant.id}|hamper`, variantId: variant.id, productId: product.id, productSlug: product.slug, name: product.name,
        price: Math.round(product.price * (1 - discountPct / 100)), image: product.image, size: variant.size, color: variant.color,
        quantity: 1, bundleId: "hamper",
      })
    }
    toast.success("Hamper added to your bag")
  }

  return (
    <div className="rounded-3xl bg-white border border-[var(--c-line,#D4ECFD)] p-6 md:p-8 space-y-5">
      <h2 className="text-2xl font-heading font-black text-[var(--c-navy,#0D4478)]">{title}</h2>
      {steps.map((step, i) => (
        <label key={step.name} className="flex items-center gap-3 text-sm font-bold text-[var(--c-navy,#0D4478)]">
          <span className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-[#EEF8FF]">
            {chosen[i].product.image && <Image src={chosen[i].product.image} alt="" fill sizes="56px" className="object-cover" />}
          </span>
          <span className="flex-1 min-w-0">
            {step.name}
            <select className="block w-full mt-1 border border-[var(--c-line,#D4ECFD)] rounded-lg px-3 py-2 text-sm font-normal bg-white" value={picked[i]} onChange={(e) => setPicked(picked.map((v, j) => (j === i ? e.target.value : v)))}>
              {step.products.flatMap((p) => p.variants.map((v) => (
                <option key={v.id} value={`${p.id}:${v.id}`}>{p.name} — {v.size} / {v.color} (৳{p.price.toLocaleString()})</option>
              )))}
            </select>
          </span>
        </label>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--c-line,#D4ECFD)] pt-4">
        <p className="font-mono font-black text-xl text-[var(--c-navy,#0D4478)]">
          ৳{price.toLocaleString()} {price < full && <s className="text-sm font-normal text-[#55636F]">৳{full.toLocaleString()}</s>}
        </p>
        <button type="button" onClick={add} className="px-6 py-3 rounded-full bg-[var(--c-pink,#C4336A)] text-white text-sm font-bold">Add hamper to bag</button>
      </div>
    </div>
  )
}
