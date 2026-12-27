"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/admin/ui/Button"
import { controlClass, Field } from "@/components/admin/ui/Field"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import type { Landing } from "@/lib/landing"
import { fromTemplate, TEMPLATES } from "@/lib/landingTemplates"

type Row = { slug: string; page: Landing; views: number; orders: number; sales: number }

const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60)

export default function LandingList({ pages, products }: { pages: Row[]; products: { id: string; name: string }[] }) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [link, setLink] = useState("")
  const [productId, setProductId] = useState("")
  const [template, setTemplate] = useState("Simple")
  const [busy, setBusy] = useState(false)
  const slug = toSlug(link || name)

  async function create(newSlug: string, page: Landing) {
    setBusy(true)
    const res = await fetch("/api/admin/landing", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: newSlug, page, create: true }) })
    setBusy(false)
    if (!res.ok) return toast.error((await res.json().catch(() => ({}))).error || "Could not create the page")
    router.push(`/admin/landing-pages/${newSlug}`)
  }

  async function remove(r: Row) {
    if (!(await confirmDialog({ title: `Delete "${r.page.title}"?`, description: "Its link stops working. Orders already placed stay.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await fetch(`/api/admin/landing?slug=${r.slug}`, { method: "DELETE" })
    if (!res.ok) return toast.error("Could not delete")
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <form className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft md:grid-cols-[1fr_1fr_1fr_1fr_auto] md:items-end"
        onSubmit={(e) => { e.preventDefault(); if (name && productId && slug.length > 1) create(slug, fromTemplate(template, name, productId)); else toast.error("Give a name, a link in English letters and a product") }}>
        <Field label="Page name"><input className={controlClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={`Link: /l/${slug || "…"}`}><input className={controlClass} placeholder="english-letters" value={link} onChange={(e) => setLink(e.target.value)} /></Field>
        <Field label="Product">
          <select className={controlClass} value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="">Choose…</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Start from"><select className={controlClass} value={template} onChange={(e) => setTemplate(e.target.value)}>{Object.keys(TEMPLATES).map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Button type="submit" loading={busy}>Create page</Button>
      </form>

      {pages.length === 0 && <p className="text-sm text-muted-foreground">No landing pages yet. Create one above.</p>}
      {pages.map((r) => (
        <div key={r.slug} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft">
          <div className="mr-auto min-w-0">
            <Link href={`/admin/landing-pages/${r.slug}`} className="font-bold hover:underline">{r.page.title}</Link>
            <p className="text-xs text-muted-foreground">/l/{r.slug} · {r.page.published}{r.page.testWith ? ` · /go/${r.slug} tests it against ${r.page.testWith}` : ""}</p>
          </div>
          <p className="text-sm">{r.views} visitors · {r.orders} orders · {r.views ? ((r.orders / r.views) * 100).toFixed(1) : "0"}% · ৳{r.sales.toLocaleString()}</p>
          <Button size="sm" variant="secondary" onClick={() => { void navigator.clipboard.writeText(`${window.location.origin}/l/${r.slug}`); toast.success("Link copied") }}>Copy link</Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => create(`${r.slug.slice(0, 50)}-copy${Math.random().toString(36).slice(2, 5)}`, { ...r.page, title: `${r.page.title} (copy)`, published: "Draft", testWith: "" })}>Duplicate</Button>
          <Button size="sm" variant="ghost" onClick={() => remove(r)}>Delete</Button>
        </div>
      ))}
    </div>
  )
}
