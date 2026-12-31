"use client"

import { useState } from "react"
import { toast } from "sonner"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type Preview = { count: number; sample: { id: string; name: string; old: number; next: number }[] }
const select = "h-9 rounded-md border bg-background px-2 text-sm"

export default function SaleCard({ categories, products }: { categories: { id: string; name: string }[]; products: { id: string; name: string; price: number; onSale: boolean }[] }) {
  const [scope, setScope] = useState("PICK")
  const [picked, setPicked] = useState<string[]>([])
  const [search, setSearch] = useState("")
  const [mode, setMode] = useState("PERCENT")
  const [amount, setAmount] = useState("")
  const [round, setRound] = useState("0")
  const [preview, setPreview] = useState<(Preview & { action: string }) | null>(null)
  const [busy, setBusy] = useState(false)
  const money = (n: number) => `৳${n.toLocaleString()}`
  const found = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || picked.includes(p.id))

  async function run(action: string, apply: boolean) {
    setBusy(true)
    const res = await fetch("/api/admin/products/sale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, apply, mode, amount: Number(amount), round: Number(round), ...(scope === "PICK" ? { productIds: picked } : { categoryId: scope === "ALL" ? "" : scope }) }),
    }).catch(() => null)
    const d = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return toast.error(d?.error || "Failed")
    if (!apply) return setPreview({ ...d, action })
    toast.success(action === "END" ? `Sale ended on ${d.count} products` : `${d.count} products are on sale`)
    setTimeout(() => window.location.reload(), 800)
  }

  async function apply() {
    const end = preview!.action === "END"
    if (await confirmDialog({ title: end ? `End the sale on ${preview!.count} products?` : `Put ${preview!.count} products on sale?`, description: "This changes prices on the live store right away.", confirmLabel: end ? "End sale" : "Start sale" })) run(preview!.action, true)
  }

  return (
    <div className="space-y-4 rounded-xl border bg-card p-5">
      <div>
        <h2 className="font-heading text-lg font-bold">Put on sale</h2>
        <p className="text-sm text-muted-foreground">Lowers the price, shows the old one crossed out and lists the products under Sale. End sale puts the old price back.</p>
      </div>
      <label className="block space-y-1 text-sm font-medium">Which products
        <select className={`${select} block w-full`} value={scope} onChange={(e) => { setScope(e.target.value); setPreview(null) }}>
          <option value="PICK">Products I choose</option>
          <option value="ALL">All active products</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      {scope === "PICK" && (
        <div className="space-y-2">
          <Input type="search" aria-label="Search products" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="max-h-56 overflow-y-auto rounded-md border p-1">
            {found.map((p) => (
              <label key={p.id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded px-2 text-sm hover:bg-muted">
                <input type="checkbox" checked={picked.includes(p.id)} onChange={(e) => { setPicked(e.target.checked ? [...picked, p.id] : picked.filter((x) => x !== p.id)); setPreview(null) }} />
                <span className="flex-1">{p.name}</span>
                {p.onSale && <span className="text-xs font-semibold text-success">On sale</span>}
                <span className="text-muted-foreground">{money(p.price)}</span>
              </label>
            ))}
            {!found.length && <p className="p-2 text-sm text-muted-foreground">No product matches.</p>}
          </div>
          <p className="text-xs text-muted-foreground">{picked.length} chosen</p>
        </div>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm font-medium">Discount
          <Input type="number" min="0" className="w-28" placeholder="e.g. 10" value={amount} onChange={(e) => { setAmount(e.target.value); setPreview(null) }} />
        </label>
        <select aria-label="Discount type" className={select} value={mode} onChange={(e) => { setMode(e.target.value); setPreview(null) }}>
          <option value="PERCENT">%</option>
          <option value="FLAT">৳</option>
        </select>
        <select aria-label="Round to nearest" className={select} value={round} onChange={(e) => { setRound(e.target.value); setPreview(null) }}>
          <option value="0">No rounding</option>
          <option value="5">Round to ৳5</option>
          <option value="10">Round to ৳10</option>
        </select>
        <Button type="button" variant="outline" disabled={busy || !amount || (scope === "PICK" && !picked.length)} onClick={() => run("START", false)}>Preview sale</Button>
        <Button type="button" variant="ghost" disabled={busy || (scope === "PICK" && !picked.length)} onClick={() => run("END", false)}>End sale…</Button>
      </div>
      {preview && (
        <div className="space-y-2 border-t pt-3">
          <p className="text-sm"><strong>{preview.count}</strong> {preview.count === 1 ? "product" : "products"} will change.</p>
          {preview.sample.map((s) => (
            <p key={s.id} className="flex justify-between gap-3 text-sm"><span>{s.name}</span><span className="shrink-0"><span className="text-muted-foreground">{money(s.old)} → </span><b>{money(s.next)}</b></span></p>
          ))}
          {preview.count > preview.sample.length && <p className="text-xs text-muted-foreground">…and {preview.count - preview.sample.length} more.</p>}
          {preview.count > 0 && <Button type="button" disabled={busy} onClick={apply}>{preview.action === "END" ? "End sale" : "Start sale"}</Button>}
        </div>
      )}
    </div>
  )
}
