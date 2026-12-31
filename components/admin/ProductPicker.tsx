"use client"

import { useState } from "react"
import { ArrowDown, ArrowUp, GripVertical, X } from "lucide-react"
import { Input } from "@/components/ui/input"

export type PickProduct = { id: string; name: string; image?: string }

const thumb = (p: PickProduct) =>
  p.image
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={p.image} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-md object-cover" />
    : <span className="h-10 w-10 shrink-0 rounded-md bg-border" />

/** Search and tick products, then drag (or use the arrows) to put them in order. */
export function ProductPicker({ label, ids, onChange, products, showing }: {
  label: string; ids: string[]; onChange: (ids: string[]) => void; products: PickProduct[]
  /** For "show these first": what the section shows now, so it can be reordered without searching. */
  showing?: string[]
}) {
  const [q, setQ] = useState("")
  const [dragging, setDragging] = useState<number | null>(null)
  const auto = !!showing && ids.length === 0
  const chosen = (auto ? showing! : ids).map((id) => products.find((p) => p.id === id)).filter(Boolean) as PickProduct[]
  const order = chosen.map((p) => p.id)
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const found = words.length ? products.filter((p) => words.every((w) => p.name.toLowerCase().includes(w))).slice(0, 30) : []
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return
    const next = [...order]
    next.splice(to, 0, ...next.splice(from, 1))
    onChange(next)
  }
  // a product added to "show these first" goes to the top, where it can be seen
  const add = (id: string) => onChange(showing ? [id, ...order.filter((x) => x !== id)] : [...order, id])
  const button = "flex h-9 w-8 items-center justify-center rounded-md hover:bg-muted disabled:opacity-30"

  return (
    <fieldset className="space-y-2 rounded-xl border p-3">
      <legend className="px-1 text-sm font-semibold">{label}{!auto && chosen.length > 0 && ` (${chosen.length})`}</legend>
      {showing && chosen.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {auto ? "Showing now. Drag or use the arrows to change the order." : "Your own order."}
          {!auto && <button type="button" className="ml-2 underline" onClick={() => onChange([])}>Back to automatic</button>}
        </p>
      )}
      {chosen.map((p, i) => (
        <div key={p.id} draggable onDragStart={(e) => { setDragging(i); e.dataTransfer.effectAllowed = "move"; e.stopPropagation() }}
          onDragOver={(e) => { if (dragging !== null) { e.preventDefault(); e.stopPropagation() } }}
          onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (dragging !== null) move(dragging, i); setDragging(null) }}
          onDragEnd={() => setDragging(null)}
          className={`flex items-center gap-2 rounded-lg bg-muted p-1.5 ${dragging === i ? "opacity-50" : ""}`}>
          <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground" />
          {thumb(p)}
          <span className="min-w-0 flex-1 truncate text-xs font-medium" title={p.name}>{i + 1}. {p.name}</span>
          <button type="button" className={button} aria-label={`Move ${p.name} up`} disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp className="h-4 w-4" /></button>
          <button type="button" className={button} aria-label={`Move ${p.name} down`} disabled={i === chosen.length - 1} onClick={() => move(i, i + 1)}><ArrowDown className="h-4 w-4" /></button>
          {!auto && <button type="button" className={button} aria-label={`Remove ${p.name}`} onClick={() => onChange(order.filter((id) => id !== p.id))}><X className="h-4 w-4" /></button>}
        </div>
      ))}
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products to add" aria-label={`Search products for ${label}`} />
      {words.length > 0 && (
        <div className="max-h-64 overflow-y-auto rounded-lg border">
          {found.length === 0 && <p className="p-3 text-xs text-muted-foreground">No product matches.</p>}
          {found.map((p) => (
            <label key={p.id} className="flex cursor-pointer items-center gap-2 p-1.5 hover:bg-muted">
              <input type="checkbox" checked={!auto && order.includes(p.id)} onChange={(e) => (e.target.checked ? add(p.id) : onChange(order.filter((id) => id !== p.id)))} />
              {thumb(p)}
              <span className="min-w-0 flex-1 truncate text-xs">{p.name}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  )
}
