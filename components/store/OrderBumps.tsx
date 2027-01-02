"use client"

import { variantImage } from "@/lib/variantImage"
import { useEffect, useState } from "react"
import Image from "next/image"
import { useCartStore } from "@/store/useCartStore"

// Offers set up in Admin → Order bumps, shown at checkout.
export default function OrderBumps({ subtotal }: { subtotal: number }) {
  const { items, addItem } = useCartStore()
  const [bumps, setBumps] = useState<any[]>([])

  useEffect(() => {
    fetch(`/api/store/order-bumps?cartTotal=${subtotal}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setBumps)
      .catch(() => {})
  }, [subtotal])

  const offers = bumps.filter((b) => b.variant && !items.some((i) => i.productId === b.product.id))
  if (!offers.length) return null

  return (
    <div className="space-y-3">
      {offers.map((b) => {
        const was = Number(b.variant.price ?? b.product.price)
        const now = Math.round(was * (1 - Number(b.discountPct) / 100))
        return (
          <div key={b.id} className="flex items-center gap-3 border border-dashed border-[var(--c-pink,#C4336A)] rounded-xl p-3">
            <div className="relative w-14 h-14 shrink-0 rounded-lg overflow-hidden bg-bunny-muted">
              <Image src={variantImage(b.product.images, b.variant.size, b.variant.color) || "/placeholder.jpg"} alt="" fill sizes="56px" className="object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold">{b.headline}</p>
              <p className="text-xs text-bunny-text-muted">
                {b.product.name} ({b.variant.size}) — ৳{now.toLocaleString()} {now < was && <s>৳{was.toLocaleString()}</s>}
              </p>
            </div>
            <button
              type="button"
              onClick={() => addItem({
                id: b.variant.id, variantId: b.variant.id, productId: b.product.id, productSlug: b.product.slug,
                name: b.product.name, price: now, image: variantImage(b.product.images, b.variant.size, b.variant.color) || "", quantity: 1,
                size: b.variant.size, color: b.variant.color, bumpId: b.id,
              })}
              className="px-4 py-2 rounded-full bg-[var(--c-pink,#C4336A)] text-white text-xs font-bold shrink-0"
            >
              Add
            </button>
          </div>
        )
      })}
    </div>
  )
}
