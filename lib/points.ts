import { randomBytes } from "crypto"
import { Prisma } from "@prisma/client"
import prisma from "@/lib/prisma"
import { awardPoints, getSettings } from "@/lib/loyalty"
import { phoneKey } from "@/lib/buyers"

// Most buyers order without an account, so their points are worked out from their delivered
// orders by phone. `points:<phone>` keeps what was added as a bonus and what was turned into coupons.
// Account holders use the usual points ledger.

export type Extra = { bonus: number; used: number }
export const POINTS_PREFIX = "points:"
export const parseExtra = (raw?: string | null): Extra => {
  try { const v = JSON.parse(raw || "{}"); return { bonus: Number(v.bonus) || 0, used: Number(v.used) || 0 } } catch { return { bonus: 0, used: 0 } }
}

export async function guestBalances() {
  const [orders, rows, rate] = await Promise.all([
    prisma.order.findMany({ where: { userId: null, status: "DELIVERED" }, select: { shippingPhone: true, shippingName: true, total: true, createdAt: true }, orderBy: { createdAt: "desc" } }),
    prisma.setting.findMany({ where: { key: { startsWith: POINTS_PREFIX } } }),
    getSettings(),
  ])
  const extra = new Map(rows.map((r) => [r.key.slice(POINTS_PREFIX.length), parseExtra(r.value)]))
  const map = new Map<string, { phone: string; name: string; spent: number; lastAt: Date }>()
  for (const o of orders) {
    const phone = phoneKey(o.shippingPhone || "")
    if (!/^01\d{9}$/.test(phone)) continue
    const b = map.get(phone) ?? { phone, name: o.shippingName, spent: 0, lastAt: o.createdAt }
    b.spent += Number(o.total)
    map.set(phone, b)
  }
  return [...map.values()].map((b) => {
    const e = extra.get(b.phone)
    const points = Math.max(0, Math.floor(b.spent / rate.pointsPerTaka) + (e?.bonus ?? 0) - (e?.used ?? 0))
    return { ...b, points, value: Math.floor(points / rate.redemptionRate) }
  })
}

export async function addBonus(phone: string, points: number) {
  const key = POINTS_PREFIX + phone
  const row = await prisma.setting.findUnique({ where: { key } })
  const value = JSON.stringify({ ...parseExtra(row?.value), bonus: parseExtra(row?.value).bonus + points })
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
}

/** All of a buyer's points as a one-time coupon. */
export async function pointsToCoupon(phone: string) {
  const buyer = (await guestBalances()).find((b) => b.phone === phone)
  if (!buyer || buyer.value < 1) return null
  const { redemptionRate } = await getSettings()
  const spend = buyer.value * redemptionRate
  const code = `PTS${randomBytes(4).toString("hex").toUpperCase()}`
  const key = POINTS_PREFIX + phone
  const extraBefore = (await prisma.setting.findUnique({ where: { key } }))?.value
  // serializable, so two taps cannot spend the same points twice
  await prisma.$transaction(async (tx) => {
    const e = parseExtra((await tx.setting.findUnique({ where: { key } }))?.value)
    const used = parseExtra(extraBefore).used
    if (e.used !== used) throw new Error("Points already used")
    const value = JSON.stringify({ bonus: e.bonus, used: e.used + spend })
    await tx.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
    await tx.coupon.create({ data: { code, type: "FLAT", value: buyer.value, maxUses: 1, expiresAt: new Date(Date.now() + 90 * 86_400_000) } })
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
  return { code, value: buyer.value, name: buyer.name }
}

/** Account holders: points for every delivered order that has none yet, however it got delivered. */
export async function awardDelivered() {
  const orders = await prisma.order.findMany({ where: { userId: { not: null }, status: "DELIVERED" }, select: { id: true, userId: true, total: true } })
  const done = new Set((await prisma.loyaltyPoint.findMany({ where: { orderId: { in: orders.map((o) => o.id) } }, select: { orderId: true } })).map((p) => p.orderId))
  let count = 0
  for (const o of orders) if (!done.has(o.id) && (await awardPoints(o.userId!, o.id, Number(o.total)))) count++
  return count
}
