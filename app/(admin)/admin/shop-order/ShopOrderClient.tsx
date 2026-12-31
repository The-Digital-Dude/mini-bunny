"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/admin/ui/Button"
import { ProductPicker, type PickProduct } from "@/components/admin/ProductPicker"

export default function ShopOrderClient({ initial, products }: { initial: string[]; products: PickProduct[] }) {
  const [ids, setIds] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [busy, setBusy] = useState(false)
  const changed = JSON.stringify(ids) !== JSON.stringify(saved)

  const save = async () => {
    setBusy(true)
    const res = await fetch("/api/admin/shop-order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) }).catch(() => null)
    setBusy(false)
    if (!res?.ok) { toast.error((await res?.json().catch(() => null))?.error || "Could not save"); return }
    setSaved(ids)
    toast.success("Shop order saved")
  }

  return (
    <div className="max-w-2xl space-y-4">
      <ProductPicker label="Shown first" ids={ids} onChange={setIds} products={products} />
      <Button onClick={save} disabled={busy || !changed}>{busy ? "Saving…" : "Save order"}</Button>
    </div>
  )
}
