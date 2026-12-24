"use client"

import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type Preview = {
  applied: boolean
  count: number
  totalProducts: number
  withVariantOverrides: number
  sample: { id: string; name: string; old: number; next: number }[]
}

export default function BulkPriceClient({ categories }: { categories: { id: string; name: string }[] }) {
  const [categoryId, setCategoryId] = useState("")
  const [mode, setMode] = useState<"PERCENT" | "FLAT">("PERCENT")
  const [direction, setDirection] = useState<"UP" | "DOWN">("DOWN")
  const [amount, setAmount] = useState("")
  const [round, setRound] = useState("0")
  const [preview, setPreview] = useState<Preview | null>(null)
  const [busy, setBusy] = useState(false)

  const signed = () => (direction === "DOWN" ? -1 : 1) * Math.abs(Number(amount) || 0)
  const money = (n: number) => `৳${n.toLocaleString()}`
  const scopeName = categoryId ? categories.find((c) => c.id === categoryId)?.name : "all active products"

  async function run(apply: boolean) {
    if (!Number(amount)) { toast.error("Enter an amount"); return }
    setBusy(true)
    try {
      const res = await fetch("/api/admin/products/bulk-price", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: categoryId || undefined, mode, amount: signed(), round: Number(round), apply }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || "Failed")
      setPreview(d)
      if (apply) { toast.success(`${d.count} product prices updated`); setPreview(null); setAmount("") }
    } catch (e: any) {
      toast.error(e.message || "Failed")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border bg-card p-5 grid gap-4 sm:grid-cols-2">
        <div className="space-y-1 sm:col-span-2">
          <label className="text-sm font-medium" htmlFor="bp-cat">Apply to</label>
          <select id="bp-cat" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPreview(null) }}>
            <option value="">All active products</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Change</label>
          <div className="flex gap-2">
            <select className="h-9 rounded-md border bg-background px-2 text-sm" value={direction} onChange={(e) => { setDirection(e.target.value as any); setPreview(null) }}>
              <option value="DOWN">Decrease</option>
              <option value="UP">Increase</option>
            </select>
            <Input type="number" min="0" placeholder="e.g. 10" value={amount} onChange={(e) => { setAmount(e.target.value); setPreview(null) }} />
            <select className="h-9 rounded-md border bg-background px-2 text-sm" value={mode} onChange={(e) => { setMode(e.target.value as any); setPreview(null) }}>
              <option value="PERCENT">%</option>
              <option value="FLAT">৳</option>
            </select>
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="bp-round">Round to nearest</label>
          <select id="bp-round" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={round} onChange={(e) => { setRound(e.target.value); setPreview(null) }}>
            <option value="0">No rounding</option>
            <option value="5">৳5</option>
            <option value="10">৳10</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <Button type="button" variant="outline" onClick={() => run(false)} disabled={busy}>{busy && !preview ? "Calculating…" : "Preview changes"}</Button>
        </div>
      </div>

      {preview && (
        <div className="rounded-xl border bg-card p-5 space-y-3">
          <p className="text-sm">
            <strong>{preview.count}</strong> of {preview.totalProducts} products in <strong>{scopeName}</strong> will change.
          </p>
          {preview.withVariantOverrides > 0 && (
            <p className="text-xs text-warning">{preview.withVariantOverrides} of them have size-specific prices set in Inventory; those size prices stay as they are.</p>
          )}
          {preview.count === 0 ? (
            <p className="text-sm text-muted-foreground">No product price would change.</p>
          ) : (
            <>
              <table className="admin-table-cards w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-1">Product</th><th className="py-1 text-right">Now</th><th className="py-1 text-right">After</th></tr></thead>
                <tbody>
                  {preview.sample.map((s) => (
                    <tr key={s.id} className="border-t">
                      <td className="py-1.5 pr-2">{s.name}</td>
                      <td data-label="Now" className="py-1.5 text-right text-muted-foreground">{money(s.old)}</td>
                      <td data-label="After" className={`py-1.5 text-right font-semibold ${s.next < s.old ? "text-success" : "text-danger"}`}>{money(s.next)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.count > preview.sample.length && <p className="text-xs text-muted-foreground">…and {preview.count - preview.sample.length} more.</p>}
              <Button type="button" onClick={async () => { if (await confirmDialog({ title: `Change ${preview.count} product prices?`, description: "This updates the live store right away.", confirmLabel: "Change prices" })) run(true) }} disabled={busy}>
                {busy ? "Applying…" : `Apply to ${preview.count} products`}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
