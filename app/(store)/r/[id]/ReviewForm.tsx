"use client"

import { useState } from "react"

const input = "w-full rounded-xl border border-[var(--c-line,#D4ECFD)] bg-white px-4 py-3 text-base text-[#24303E]"

export default function ReviewForm({ orderId, points }: { orderId: string; points: number }) {
  const [rating, setRating] = useState(0)
  const [state, setState] = useState<"" | "busy" | "done">("")
  const [error, setError] = useState("")

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!rating) return setError("স্টার দিন")
    const body = new FormData(e.currentTarget)
    body.set("orderId", orderId)
    body.set("rating", String(rating))
    setState("busy")
    setError("")
    const res = await fetch("/api/store/photo-review", { method: "POST", body }).catch(() => null)
    if (res?.ok) return setState("done")
    setState("")
    setError((await res?.json().catch(() => null))?.error || "পাঠানো যায়নি, আবার চেষ্টা করুন")
  }

  if (state === "done") return <p className="font-bold">ধন্যবাদ! আপনার মতামত পেয়েছি।</p>
  return (
    <form onSubmit={submit} className="space-y-4">
      <div role="radiogroup" aria-label="Stars" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star`} onClick={() => setRating(n)} className={`h-12 w-12 text-3xl ${n <= rating ? "text-[var(--c-pink,#C4336A)]" : "text-[#B8C4CF]"}`}>★</button>
        ))}
      </div>
      <textarea name="text" rows={4} maxLength={600} aria-label="Your words" placeholder="পণ্যটি কেমন লেগেছে?" className={input} />
      <label className="block text-sm font-bold">ছবি দিন (আমরা ছবিটি অনুমোদন করলে {points} পয়েন্ট পাবেন)
        <input name="photo" type="file" accept="image/*" className={`${input} mt-1`} />
      </label>
      {error && <p role="alert" className="font-bold text-[#C4336A]">{error}</p>}
      <button type="submit" disabled={state === "busy"} className="min-h-12 w-full rounded-full bg-[var(--c-pink,#C4336A)] font-bold text-white disabled:opacity-50">{state === "busy" ? "…" : "পাঠান"}</button>
    </form>
  )
}
