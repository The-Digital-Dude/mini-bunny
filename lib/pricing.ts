import prisma from "@/lib/prisma"
import { applyFlashSaleDiscount, getActiveFlashSaleBatch } from "@/lib/flashSale"
import { resolvePrice } from "@/lib/priceResolver"
import { getContent } from "@/lib/siteContentServer"
import { HAMPER_STEPS } from "@/lib/siteContent"

export type PriceItem = {
  id?: string
  variantId: string
  quantity: number
  draftId?: string
  bumpId?: string
  bundleId?: string
  addons?: { id: string; value?: string }[]
}

export async function getMembership(userId?: string | null) {
  if (!userId) return null
  const sub = await prisma.membershipSubscription.findFirst({
    where: { userId, status: "ACTIVE", OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }] },
    include: { plan: true },
  })
  return sub ? { name: sub.plan.name, discountPct: Number(sub.plan.discountPct), freeShipping: sub.plan.freeShipping } : null
}

/**
 * The one place a cart line gets its price: size/colour price, then flash sale,
 * price rules and order-bump discount, plus add-ons. A live draft order's agreed
 * price wins over the discounts. `lines` is in the same order as `items`.
 */
export async function priceItems(items: PriceItem[], userId?: string | null) {
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: items.map((i) => i.variantId) } },
    include: { product: { select: { id: true, price: true, isActive: true, categoryId: true, addons: true } } },
  })
  const variantMap = Object.fromEntries(variants.map((v) => [v.id, v]))
  const sales = await getActiveFlashSaleBatch(variants.map((v) => ({ id: v.product.id, categoryId: v.product.categoryId })))

  const draftIds = items.map((i) => i.draftId).filter(Boolean) as string[]
  const drafts = draftIds.length
    ? await prisma.draftOrder.findMany({
        where: { id: { in: draftIds }, status: "OPEN", OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }] },
      })
    : []
  const bumpIds = items.map((i) => i.bumpId).filter(Boolean) as string[]
  const bumps = bumpIds.length ? await prisma.orderBump.findMany({ where: { id: { in: bumpIds }, isActive: true } }) : []
  const listTotal = items.reduce((s, i) => {
    const v = variantMap[i.variantId]
    return v ? s + Number(v.price ?? v.product.price) * i.quantity : s
  }, 0)

  const lines: { price: number; addonText: string }[] = []
  for (const item of items) {
    const v = variantMap[item.variantId]
    if (!v) { lines.push({ price: 0, addonText: "" }); continue }

    let price: number | null = null
    const draft = drafts.find((d) => d.id === item.draftId)
    if (draft) {
      let agreed: any[] = []
      try { agreed = JSON.parse(draft.items) } catch {}
      const line = agreed.find((l) => l.variantId === item.variantId && item.quantity <= l.quantity)
      if (line) price = Number(line.price)
    }
    if (price === null) {
      const base = Number(v.price ?? v.product.price)
      price = applyFlashSaleDiscount(base, sales.get(v.product.id) ?? null)
      price = await resolvePrice({ productId: v.product.id, basePrice: price, quantity: item.quantity, userId: userId ?? undefined })
      const bump = bumps.find((b) => b.id === item.bumpId && b.productId === v.product.id)
      if (bump && item.quantity === 1 && listTotal - base >= Number(bump.triggerMinTotal ?? 0)) {
        price = price * (1 - Number(bump.discountPct) / 100)
      }
    }

    const extras: string[] = []
    for (const picked of item.addons ?? []) {
      const addon = v.product.addons.find((a) => a.id === picked.id)
      if (!addon) continue
      let options: any[] = []
      try { options = JSON.parse(addon.options) } catch {}
      const option = options.find((o) => o.value === picked.value)
      price += Number(addon.priceModifier) + Number(option?.priceModifier ?? 0)
      extras.push(option ? `${addon.label}: ${option.label}` : addon.label)
    }
    lines.push({ price: Math.round(price), addonText: extras.join(", ") })
  }
  await applySetDiscounts(items, variantMap, lines)
  return { variantMap, lines }
}

/** Takes the bundle or hamper discount off a group only when the whole set is in the cart. */
async function applySetDiscounts(items: PriceItem[], variantMap: Record<string, any>, lines: { price: number }[]) {
  const ids = [...new Set(items.map((i) => i.bundleId).filter(Boolean))] as string[]
  for (const id of ids) {
    const group = items.map((item, n) => ({ item, n, productId: variantMap[item.variantId]?.product.id })).filter((g) => g.item.bundleId === id && g.productId)
    let pct = 0
    let eligible: typeof group = []
    if (id === "hamper") {
      const content = await getContent("gifts")
      let complete = true
      for (const step of HAMPER_STEPS) {
        const allowed = content.hamperItems.filter((h: any) => h.step === step).map((h: any) => h.productId)
        if (!allowed.length) continue
        const match = group.find((g) => allowed.includes(g.productId) && g.item.quantity === 1 && !eligible.includes(g))
        if (match) eligible.push(match)
        else complete = false
      }
      if (complete) pct = Number(content.hamperDiscount) || 0
    } else {
      const bundle = await prisma.bundle.findFirst({ where: { id, isActive: true }, include: { items: true } })
      if (!bundle) continue
      eligible = group.filter((g) => bundle.items.some((b) => b.productId === g.productId && g.item.quantity === b.quantity))
      const needed = bundle.type === "PICK_N" ? bundle.minItems ?? bundle.items.length : bundle.items.length
      if (new Set(eligible.map((g) => g.productId)).size >= needed) pct = Number(bundle.discountPct ?? 0)
    }
    if (pct > 0 && pct <= 90) for (const g of eligible) lines[g.n].price = Math.round(lines[g.n].price * (1 - pct / 100))
  }
}
