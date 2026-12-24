import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import ReviewsClient from "./ReviewsClient"

export default async function ReviewsPage() {
  const reviews = await prisma.review.findMany({
    where: { isApproved: false },
    orderBy: { createdAt: "desc" },
    take: 2000,
    include: {
      user: { select: { name: true, email: true } },
      product: { select: { name: true, slug: true } },
      media: true,
    },
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Reviews" description="Approve or delete customer reviews." />
      <ReviewsClient initialReviews={reviews as any} />
    </div>
  )
}
