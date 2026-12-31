"use client"

import { uploadImage } from "@/lib/uploadImage"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { controlClass } from "@/components/admin/ui/Field"
import { useState } from "react"
import { toast } from "sonner"
import { Trash2, ArrowUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { Field } from "@/lib/siteContent"
import { ProductPicker } from "@/components/admin/ProductPicker"

type Product = { id: string; name: string; image?: string }
type Category = { slug: string; name: string }

const upload = (file: File) =>
  uploadImage(file, "banner-images").catch((e) => { toast.error(e.message); return null })

export function Fields({ fields, value, onChange, products, categories, showing }: { fields: Field[]; value: any; onChange: (v: any) => void; products: Product[]; categories: Category[]; showing?: string[] }) {
  return (
    <div className="space-y-3">
      {fields.map((f) => {
        const v = value?.[f.key]
        const set = (next: any) => onChange({ ...value, [f.key]: next })
        if (f.type === "list" && f.item.length === 1 && f.item[0].type === "product") {
          const key = f.item[0].key
          return <ProductPicker key={f.key} label={f.label} products={products} showing={f.key === "pinned" ? showing : undefined} ids={(v ?? []).map((r: any) => r[key]).filter(Boolean)} onChange={(ids) => set(ids.map((id) => ({ [key]: id })))} />
        }
        if (f.type === "list") {
          const rows: any[] = v ?? []
          return (
            <fieldset key={f.key} className="rounded-xl border p-3 space-y-3">
              <legend className="px-1 text-sm font-semibold">{f.label}</legend>
              {rows.map((row, i) => (
                <ListRow key={i} startOpen={rows.length === 1 || !Object.values(row).some(Boolean)} title={`${i + 1}. ${Object.values(row).find((x) => typeof x === "string" && x && !/^(http|\/)/.test(x)) ?? "Item"}`}>
                  <Fields fields={f.item} value={row} products={products} categories={categories} onChange={(r) => set(rows.map((x, j) => (j === i ? r : x)))} />
                  <div className="flex justify-end gap-1">
                    <Button type="button" variant="outline" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => { const n = [...rows]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n) }}><ArrowUp className="h-4 w-4" /></Button>
                    <Button type="button" variant="outline" size="icon" aria-label="Remove" onClick={async () => { if (await confirmDialog({ title: "Remove this item?", description: "It is removed from the shop when you save.", confirmLabel: "Remove", tone: "danger" })) set(rows.filter((_, j) => j !== i)) }}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </ListRow>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => set([...rows, {}])}>Add</Button>
            </fieldset>
          )
        }
        return (
          <div key={f.key} className="text-xs font-medium space-y-1">
            <p>{f.label}</p>
            {f.type === "textarea" ? (
              <Textarea aria-label={f.label} rows={2} value={v ?? ""} onChange={(e) => set(e.target.value)} />
            ) : f.type === "select" || f.type === "product" || f.type === "category" ? (
              <select aria-label={f.label} className={controlClass} value={v ?? ""} onChange={(e) => set(e.target.value)}>
                <option value="">Choose…</option>
                {f.type === "select"
                  ? f.options.map((o) => <option key={o} value={o}>{o}</option>)
                  : f.type === "category"
                  ? categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)
                  : products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            ) : f.type === "color" ? (
              <div className="flex items-center gap-3">
                <input aria-label={f.label} type="color" className="h-10 w-14 cursor-pointer rounded-lg border border-border" value={v || "#ffffff"} onChange={(e) => set(e.target.value)} />
                {v ? <button type="button" className="underline" onClick={() => set("")}>Use standard</button> : <span className="text-muted-foreground">Standard</span>}
              </div>
            ) : f.type === "image" ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {v && <img src={v} alt="" className="h-14 w-14 rounded-md object-cover" />}
                <input aria-label={f.label} type="file" accept="image/*" className="text-xs" onChange={async (e) => { const file = e.target.files?.[0]; if (file) { const url = await upload(file); if (url) set(url) } }} />
                {v && <button type="button" className="underline" onClick={() => set("")}>Remove</button>}
              </div>
            ) : (
              <Input aria-label={f.label} type={f.type === "datetime" ? "datetime-local" : "text"} value={v ?? ""} onChange={(e) => set(e.target.value)} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// one list entry, folded so a long list stays short
function ListRow({ title, startOpen, children }: { title: string; startOpen: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(startOpen)
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="rounded-lg bg-muted">
      <summary className="min-h-10 cursor-pointer truncate px-3 py-2.5 text-sm font-medium">{title}</summary>
      <div className="space-y-2 px-3 pb-3">{children}</div>
    </details>
  )
}

