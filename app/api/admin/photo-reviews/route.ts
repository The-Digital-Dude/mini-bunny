import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { phoneKey } from "@/lib/buyers"
import { addBonus } from "@/lib/points"
import { REVIEW_POINTS, REVIEW_PREFIX, type PhotoReview } from "@/lib/photoReviews"

export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const { orderId, action } = await req.json().catch(() => ({}))
  const key = REVIEW_PREFIX + orderId
  const row = await prisma.setting.findUnique({ where: { key } })
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (action === "delete") {
    await prisma.setting.delete({ where: { key } })
  } else if (action === "approve" || action === "approveText") {
    const review = JSON.parse(row.value) as PhotoReview
    // a photo the admin turns down is not shown and earns nothing
    if (action === "approveText") review.photo = ""
    if (!review.approved) {
      await prisma.setting.update({ where: { key }, data: { value: JSON.stringify({ ...review, approved: true }) } })
      const order = review.photo ? await prisma.order.findUnique({ where: { id: review.orderId }, select: { userId: true, shippingPhone: true } }) : null
      if (order?.userId) await prisma.loyaltyPoint.create({ data: { userId: order.userId, points: REVIEW_POINTS, type: "REVIEW", orderId: review.orderId, description: "Photo review" } })
      else if (order) await addBonus(phoneKey(order.shippingPhone), REVIEW_POINTS)
    }
  } else return NextResponse.json({ error: "Unknown action" }, { status: 400 })
  await logAudit({ action: `photoReview.${action}`, entityType: "Order", entityId: String(orderId) })
  return NextResponse.json({ ok: true })
}
