"use client"

import { useState } from "react"
import { Gift, Link2, MessageCircle } from "lucide-react"
import { toast } from "sonner"

export default function ShareGiftList({ ids }: { ids: string[] }) {
  const [from, setFrom] = useState("")

  const link = () => {
    const params = new URLSearchParams({ items: ids.slice(0, 40).join(",") })
    if (from.trim()) params.set("from", from.trim())
    return `${window.location.origin}/gift-list?${params}`
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link())
      toast.success("Link copied")
    } catch {
      window.prompt("Copy this link", link())
    }
  }

  return (
    <div className="mb-8 space-y-3 rounded-2xl border border-bunny-border bg-white p-4">
      <p className="flex items-center gap-2 font-bold text-bunny-navy"><Gift className="h-4 w-4" />Share this as a gift list</p>
      <p className="text-sm text-bunny-text-muted">Send the link to family so they can buy from it.{ids.length > 40 ? " The first 40 items are included." : ""}</p>
      <div className="flex flex-wrap items-center gap-2">
        <input value={from} onChange={(e) => setFrom(e.target.value)} maxLength={30} aria-label="Name on the list" placeholder="Name on the list (optional)" className="min-h-11 w-full rounded-full border border-bunny-border px-4 text-sm sm:w-64" />
        <button type="button" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`Our baby's gift list: ${link()}`)}`, "_blank", "noopener")} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-bunny-navy px-5 text-sm font-bold text-white">
          <MessageCircle className="h-4 w-4" />Send on WhatsApp
        </button>
        <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-bunny-border px-5 text-sm font-bold text-bunny-navy">
          <Link2 className="h-4 w-4" />Copy link
        </button>
      </div>
    </div>
  )
}
