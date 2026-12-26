import prisma from "@/lib/prisma"

// Reviews from buyers without an account: one per delivered order, kept as `photoreview:<orderId>`.
export type PhotoReview = { orderId: string; name: string; rating: number; text: string; photo: string; productIds: string[]; approved: boolean; at: string }
export const REVIEW_PREFIX = "photoreview:"
export const REVIEW_POINTS = 50

export async function photoReviews() {
  const rows = await prisma.setting.findMany({ where: { key: { startsWith: REVIEW_PREFIX } } })
  return rows.flatMap((r) => { try { return [JSON.parse(r.value) as PhotoReview] } catch { return [] } }).sort((a, b) => b.at.localeCompare(a.at))
}

export const approvedFor = async (productId: string) => (await photoReviews()).filter((r) => r.approved && r.productIds.includes(productId)).slice(0, 12)
