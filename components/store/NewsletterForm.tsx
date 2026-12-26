"use client"

import { useState } from "react"

export default function NewsletterForm() {
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email) return
    setStatus("loading")
    try {
      const res = await fetch("/api/store/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      if (!res.ok) throw new Error()
      setStatus("success")
      setEmail("")
    } catch {
      setStatus("error")
    }
  }

  if (status === "success") {
    return <p className="text-sm text-current font-medium">You're subscribed!</p>
  }

  return (
    <form className="flex flex-wrap gap-2" onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address"
        required
        className="flex-1 basis-40 min-w-0 text-bunny-text bg-bunny-surface border border-bunny-border px-4 py-2 rounded-lg text-sm focus:outline-none focus:border-bunny-blue"
      />
      <button
        type="submit"
        disabled={status === "loading"}
        className="shrink-0 bg-[var(--c-pink,#C4336A)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--c-pink-dark,#B52D60)] transition-colors disabled:opacity-50"
      >
        {status === "loading" ? "..." : "Subscribe"}
      </button>
      {status === "error" && (
        <span className="text-xs text-red-500 self-center">Error, try again</span>
      )}
    </form>
  )
}
