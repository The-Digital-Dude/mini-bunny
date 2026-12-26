import prisma from "@/lib/prisma"
import { buyersFrom, parseWinback } from "@/lib/buyers"

export const loadOrders = () =>
  prisma.order.findMany({ where: { orderType: "REGULAR" }, select: { shippingPhone: true, shippingName: true, status: true, total: true, createdAt: true } })

export const winbackSettings = async () => parseWinback((await prisma.setting.findUnique({ where: { key: "winback" } }))?.value)

/** Who has been messaged: `followup:<kind>:<phone>` → when, and the coupon sent. */
export async function contacted(kind: string) {
  const prefix = `followup:${kind}:`
  const rows = await prisma.setting.findMany({ where: { key: { startsWith: prefix } } })
  return new Map(rows.map((r) => {
    let v: { at?: string; code?: string } = {}
    try { v = JSON.parse(r.value) } catch {}
    return [r.key.slice(prefix.length), v]
  }))
}

/** A message counts for this long; after that the buyer can come up again. */
export const recent = (at: string | undefined, days: number) => !!at && Date.now() - new Date(at).getTime() < days * 86_400_000

export async function quietBuyers(days: number) {
  return buyersFrom(await loadOrders(), days).filter((b) => b.groups.includes("quiet"))
}
