"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Trash2, ArrowUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { SECTIONS, type Field } from "@/lib/siteContent"

type Product = { id: string; name: string }
type Category = { slug: string; name: string }

async function upload(file: File) {
  const fd = new FormData()
  fd.append("file", file)
  fd.append("bucket", "banner-images")
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd })
  const d = await res.json().catch(() => ({}))
  if (!res.ok || !d.url) { toast.error(d.error || "Upload failed"); return null }
  return d.url as string
}

function Fields({ fields, value, onChange, products, categories }: { fields: Field[]; value: any; onChange: (v: any) => void; products: Product[]; categories: Category[] }) {
  return (
    <div className="space-y-3">
      {fields.map((f) => {
        const v = value?.[f.key]
        const set = (next: any) => onChange({ ...value, [f.key]: next })
        if (f.type === "list") {
          const rows: any[] = v ?? []
          return (
            <fieldset key={f.key} className="rounded-xl border p-3 space-y-3">
              <legend className="px-1 text-sm font-semibold">{f.label}</legend>
              {rows.map((row, i) => (
                <div key={i} className="rounded-lg bg-slate-50 p-3 space-y-2">
                  <Fields fields={f.item} value={row} products={products} categories={categories} onChange={(r) => set(rows.map((x, j) => (j === i ? r : x)))} />
                  <div className="flex justify-end gap-1">
                    <Button type="button" variant="outline" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => { const n = [...rows]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n) }}><ArrowUp className="h-4 w-4" /></Button>
                    <Button type="button" variant="outline" size="icon" aria-label="Remove" onClick={() => set(rows.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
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
              <select aria-label={f.label} className="block w-full h-9 rounded-md border bg-white px-2 text-sm" value={v ?? ""} onChange={(e) => set(e.target.value)}>
                <option value="">Choose…</option>
                {f.type === "select"
                  ? f.options.map((o) => <option key={o} value={o}>{o}</option>)
                  : f.type === "category"
                  ? categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)
                  : products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            ) : f.type === "image" ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {v && <img src={v} alt="" className="h-14 w-14 rounded-md object-cover" />}
                <input aria-label={f.label} type="file" accept="image/*" className="text-xs" onChange={async (e) => { const file = e.target.files?.[0]; if (file) { const url = await upload(file); if (url) set(url) } }} />
                {v && <button type="button" className="underline" onClick={() => set("")}>Remove</button>}
              </div>
            ) : (
              <Input aria-label={f.label} value={v ?? ""} onChange={(e) => set(e.target.value)} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function ContentClient({ initial, products, categories }: { initial: Record<string, any>; products: Product[]; categories: Category[] }) {
  const [values, setValues] = useState(initial)
  const [tab, setTab] = useState(Object.keys(SECTIONS)[0])
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    const res = await fetch(`/api/admin/content/${tab}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values[tab]) })
    setBusy(false)
    if (res.ok) toast.success("Saved")
    else toast.error("Could not save")
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {Object.entries(SECTIONS).map(([k, s]) => (
          <Button key={k} type="button" variant={k === tab ? "default" : "outline"} size="sm" onClick={() => setTab(k)}>{s.label}</Button>
        ))}
      </div>
      <div className="rounded-xl border bg-white p-4 space-y-4">
        <p className="text-sm text-muted-foreground">{SECTIONS[tab].help}</p>
        <Fields key={tab} fields={SECTIONS[tab].fields} value={values[tab]} products={products} categories={categories} onChange={(v) => setValues({ ...values, [tab]: v })} />
        <Button type="button" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
      </div>
    </div>
  )
}
