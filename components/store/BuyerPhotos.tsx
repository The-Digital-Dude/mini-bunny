import type { PhotoReview } from "@/lib/photoReviews"

export default function BuyerPhotos({ reviews }: { reviews: Pick<PhotoReview, "orderId" | "name" | "rating" | "text" | "photo">[] }) {
  if (!reviews.length) return null
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {reviews.map((r) => (
        <figure key={r.orderId} className="rounded-2xl border border-[var(--c-line,#D4ECFD)] bg-white p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {r.photo && <img src={r.photo} alt={`Photo from ${r.name}`} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />}
          <p className="mt-2 text-[var(--c-pink,#C4336A)]" aria-label={`${r.rating} of 5 stars`}>{"★".repeat(r.rating)}</p>
          {r.text && <blockquote className="text-sm text-[#24303E]">{r.text}</blockquote>}
          <figcaption className="mt-1 text-xs font-bold">{r.name}</figcaption>
        </figure>
      ))}
    </div>
  )
}
