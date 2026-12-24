"use client"

import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { Button } from "@/components/ui/button"
import { Star, Check, X, Trash2 } from "lucide-react"

interface Review {
  id: string
  rating: number
  title?: string
  content?: string
  isApproved: boolean
  createdAt: string
  user: { name?: string; email: string }
  product: { name: string; slug: string }
}

interface Props {
  initialReviews: Review[]
}

export default function ReviewsClient({ initialReviews }: Props) {
  const [filter, setFilter] = useState<"pending" | "approved" | "all">("pending")
  const [reviews, setReviews] = useState(initialReviews)
  const pg = usePagination(reviews, 20)
  const [loading, setLoading] = useState<string | null>(null)

  async function act(id: string, action: string) {
    if (action === "delete" && !(await confirmDialog({ title: "Delete this review?", description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    setLoading(id)
    const res = await apiAction(`/api/admin/reviews/${id}`, { method: "PATCH", body: { action }, error: "Could not update the review" })
    if (res.ok) {
      setReviews((prev) =>
        action === "delete" ? prev.filter((r) => r.id !== id) : prev.map((r) => r.id === id ? { ...r, isApproved: action === "approve" } : r)
      )
    }
    setLoading(null)
  }

  async function fetchByFilter(f: "pending" | "approved" | "all") {
    setFilter(f)
    const res = await apiAction(`/api/admin/reviews?status=${f}`, { method: "GET", error: "Could not load reviews" })
    if (res.ok) setReviews(res.data.reviews)
  }

  const starColor = (n: number) => n >= 4 ? "text-success" : n >= 3 ? "text-warning" : "text-danger"

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(["pending", "approved", "all"] as const).map((f) => (
          <Button key={f} variant={filter === f ? "default" : "outline"} size="sm" onClick={() => fetchByFilter(f)}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </Button>
        ))}
      </div>

      {reviews.length === 0 && (
        <p className="text-muted-foreground text-center py-12">No reviews found</p>
      )}

      <div className="space-y-3">
        {pg.pageItems.map((r) => (
          <div key={r.id} className="space-y-2 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2">
                  <span className={`flex gap-0.5 ${starColor(r.rating)}`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-4 w-4" fill={i < r.rating ? "currentColor" : "none"} />
                    ))}
                  </span>
                  <StatusBadge status={r.isApproved ? "APPROVED" : "PENDING"} />
                </div>
                {r.title && <p className="font-medium">{r.title}</p>}
                {r.content && <p className="text-sm text-muted-foreground">{r.content}</p>}
                <p className="text-xs text-muted-foreground">
                  {r.user.name ?? r.user.email} · {r.product.name} · {new Date(r.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div className="flex gap-2 shrink-0">
                {!r.isApproved && (
                  <Button size="sm" variant="outline" disabled={loading === r.id} aria-label="Approve review" onClick={() => act(r.id, "approve")}>
                    <Check className="h-4 w-4 text-success" />
                  </Button>
                )}
                {r.isApproved && (
                  <Button size="sm" variant="outline" disabled={loading === r.id} aria-label="Hide review" onClick={() => act(r.id, "reject")}>
                    <X className="h-4 w-4 text-warning" />
                  </Button>
                )}
                <Button size="sm" variant="outline" disabled={loading === r.id} aria-label="Delete review" onClick={() => act(r.id, "delete")}>
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
        <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
