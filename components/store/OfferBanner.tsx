import { Tag, Sparkles } from "lucide-react"
import prisma from "@/lib/prisma"

type Offer = { key: string; text: string }

/**
 * Strip of live offers (flash sales + automatic cart discounts). Renders nothing when
 * there is no active offer. Server component, so it follows the page's ISR window.
 */
export default async function OfferBanner() {
  const now = new Date()
  let offers: Offer[] = []
  try {
    const [flash, auto, coupons] = await Promise.all([
      prisma.flashSale.findMany({
        where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
        orderBy: { endsAt: "asc" },
        take: 3,
      }),
      prisma.autoDiscount.findMany({
        where: {
          isActive: true,
          OR: [{ startsAt: null }, { startsAt: { lte: now } }],
          AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
        },
        take: 3,
      }),
      prisma.coupon.findMany({
        where: { isActive: true, showOnHome: true, OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] },
        orderBy: { createdAt: "desc" },
        take: 3,
      }),
    ])

    offers = [
      ...flash.map((f) => {
        const value = Number(f.discountValue)
        const off = f.discountType === "PERCENTAGE" ? `${value}% OFF` : `৳${value.toLocaleString()} OFF`
        const until = f.endsAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })
        return { key: `f-${f.id}`, text: `${f.name}: ${off} · ends ${until}` }
      }),
      ...coupons
        .filter((c) => c.maxUses == null || c.usedCount < c.maxUses)
        .map((c) => {
          const v = Number(c.value)
          const off = c.type === "PERCENTAGE" ? `${v}% off` : `৳${v.toLocaleString()} off`
          const min = c.minOrderAmount ? ` on orders over ৳${Number(c.minOrderAmount).toLocaleString()}` : ""
          return { key: `c-${c.id}`, text: `Use code ${c.code} for ${off}${min}` }
        }),
      ...auto.map((a) => {
        const pct = Number(a.discountPct)
        const amt = a.thresholdAmt ? Number(a.thresholdAmt) : null
        const qty = a.thresholdQty
        const text = amt
          ? `Spend ৳${amt.toLocaleString()}+ and get ${pct}% off`
          : qty
          ? `Buy ${qty}+ items and get ${pct}% off`
          : `${a.name}: ${pct}% off`
        return { key: `a-${a.id}`, text }
      }),
    ]
  } catch {
    return null
  }

  if (offers.length === 0) return null

  return (
    <div className="bg-bunny-blue/25 border-y border-bunny-blue/40" role="region" aria-label="Current offers">
      <div className="container mx-auto py-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xs sm:text-sm font-semibold text-[var(--c-navy,#0D4478)]">
        {offers.map((o, i) => (
          <span key={o.key} className="inline-flex items-center gap-1.5">
            {i % 2 === 0 ? <Tag className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
            {o.text}
          </span>
        ))}
      </div>
    </div>
  )
}
