"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/admin/ui/Button"

export default function CostInput({ variantId, label }: { variantId: string; label: string }) {
  const router = useRouter()
  const [value, setValue] = useState("")
  return (
    <form className="flex items-center gap-2 py-1" onSubmit={async (e) => {
      e.preventDefault()
      const res = await fetch("/api/admin/cost-price", { method: "PUT", body: JSON.stringify({ variantId, costPrice: value }) })
      if (!res.ok) return toast.error("Could not save")
      toast.success("Cost saved")
      router.refresh()
    }}>
      <span className="flex-1">{label}</span>
      <input required type="number" min={0} step="0.01" aria-label={`Cost price of ${label}`} className="h-10 w-28 rounded-xl border border-input bg-card px-2" placeholder="Cost ৳" value={value} onChange={(e) => setValue(e.target.value)} />
      <Button type="submit" variant="secondary" size="sm">Save</Button>
    </form>
  )
}
