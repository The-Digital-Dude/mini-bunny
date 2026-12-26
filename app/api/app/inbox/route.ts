import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

/** Everything from customers that may need an answer. */
export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  const [messages, questions, reviews, returns] = await Promise.all([
    prisma.contactMessage.findMany({ orderBy: [{ isReplied: "asc" }, { createdAt: "desc" }], take: 40 }),
    prisma.reviewQA.findMany({ where: { answer: null }, orderBy: { createdAt: "desc" }, take: 40, include: { product: { select: { name: true } } } }),
    prisma.review.findMany({ where: { isApproved: false }, orderBy: { createdAt: "desc" }, take: 40, include: { user: { select: { name: true } }, product: { select: { name: true } }, media: { select: { url: true } } } }),
    prisma.returnRequest.findMany({
      where: { status: { in: ["PENDING", "APPROVED", "RECEIVED"] } },
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { order: { select: { id: true, orderNumber: true, shippingName: true, shippingPhone: true } }, items: { include: { orderItem: { select: { productName: true, size: true } } } } },
    }),
  ])

  return NextResponse.json({
    messages: messages.map((m) => ({ id: m.id, name: m.name, email: m.email, subject: m.subject, message: m.message, isRead: m.isRead, isReplied: m.isReplied, createdAt: m.createdAt })),
    questions: questions.map((q) => ({ id: q.id, name: q.guestName, product: q.product.name, question: q.question, createdAt: q.createdAt })),
    reviews: reviews.map((r) => ({ id: r.id, name: r.user.name, product: r.product.name, rating: r.rating, comment: r.comment, photos: r.media.map((m) => m.url), createdAt: r.createdAt })),
    returns: returns.map((r) => ({
      id: r.id, orderId: r.order.id, orderNumber: r.order.orderNumber, name: r.order.shippingName, phone: r.order.shippingPhone,
      reason: r.reason, note: r.note, status: r.status, createdAt: r.createdAt,
      adminNote: r.adminNote, refundAmount: r.refundAmount === null ? null : Number(r.refundAmount),
      items: r.items.map((i) => `${i.orderItem.productName} (${i.orderItem.size}) × ${i.quantity}`).join(", "),
    })),
  })
}
