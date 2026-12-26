import { redirect } from "next/navigation"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { requireAdmin } from "@/lib/adminAuth"
import { photoReviews, REVIEW_POINTS } from "@/lib/photoReviews"
import PhotoReviewList from "./PhotoReviewList"

export const dynamic = "force-dynamic"

export default async function PhotoReviewsPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  return (
    <div className="space-y-4">
      <PageHeader title="Photo reviews" description={`Sent from the review link after delivery. Approved ones show on the product and landing pages; a photo earns ${REVIEW_POINTS} points only when you approve it.`} />
      <PhotoReviewList reviews={await photoReviews()} points={REVIEW_POINTS} />
    </div>
  )
}
