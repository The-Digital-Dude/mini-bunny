import { notFound } from "next/navigation"
import prisma from "@/lib/prisma"
import { REVIEW_POINTS, REVIEW_PREFIX } from "@/lib/photoReviews"
import ReviewForm from "./ReviewForm"

export const dynamic = "force-dynamic"
export const metadata = { title: "Your review", robots: { index: false, follow: false } }

export default async function ReviewByLink({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = await prisma.order.findUnique({ where: { id }, select: { status: true, items: { select: { productName: true } } } })
  if (!order || order.status !== "DELIVERED") notFound()
  const sent = await prisma.setting.findUnique({ where: { key: REVIEW_PREFIX + id } })
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-8 text-[var(--c-navy,#0D4478)]">
      <h1 className="font-heading text-2xl font-extrabold">আপনার মতামত দিন</h1>
      <p className="text-[#55636F]">{order.items.map((i) => i.productName).join(", ")}</p>
      {sent ? <p className="font-bold">ধন্যবাদ! আপনার মতামত পেয়েছি।</p> : <ReviewForm orderId={id} points={REVIEW_POINTS} />}
    </div>
  )
}
