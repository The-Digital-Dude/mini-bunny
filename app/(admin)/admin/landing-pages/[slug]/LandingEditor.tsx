"use client"

import { useState } from "react"
import { toast } from "sonner"
import { ArrowDown, ArrowUp, ExternalLink, Trash2 } from "lucide-react"
import { Fields } from "@/components/admin/ContentFields"
import { Button } from "@/components/admin/ui/Button"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { newSection, SECTION_KINDS, SETTING_FIELDS, type Landing } from "@/lib/landing"

const card = "space-y-3 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft"
const icon = "flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-30"

export default function LandingEditor({ slug, initial, products, others }: { slug: string; initial: Landing; products: { id: string; name: string }[]; others: string[] }) {
  const [page, setPage] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)
  const changed = JSON.stringify(page) !== JSON.stringify(saved)

  async function save() {
    setBusy(true)
    const res = await fetch("/api/admin/landing", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, page }) }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return toast.error("Could not save")
    setSaved(page)
    setVersion((v) => v + 1)
    toast.success(page.published === "Live" ? "Saved. The page is live." : "Saved as a draft.")
  }

  const sections = page.sections
  const setSections = (next: typeof sections) => setPage({ ...page, sections: next })
  const move = (i: number, to: number) => {
    const next = [...sections]
    next.splice(to, 0, ...next.splice(i, 1))
    setSections(next)
  }

  return (
    <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
      <div className="min-w-0 flex-1 space-y-3">
        <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3 shadow-bunny-soft">
          <p aria-live="polite" className="mr-auto text-sm text-muted-foreground">{changed ? "Not saved" : page.published === "Live" ? "Live" : "Draft: only you can see it"}</p>
          <a href={`/l/${slug}`} target="_blank" rel="noreferrer" className="flex min-h-10 items-center gap-1 text-sm font-medium text-bunny-blue">Open page<ExternalLink className="h-3.5 w-3.5" /></a>
          <Button size="sm" loading={busy} disabled={!changed} onClick={save}>Save</Button>
        </div>
        <div className={card}>
          <h2 className="font-heading text-base font-bold">Product, offers and order form</h2>
          <Fields fields={[...SETTING_FIELDS, { key: "testWith", label: "Test against another page (optional)", type: "select", options: others }]} value={page} products={products} categories={[]} onChange={setPage} />
          {page.testWith && <p className="text-sm text-muted-foreground">Use <b>/go/{slug}</b> in your ads: half the visitors see this page and half see /l/{page.testWith}. Both must be Live. Compare them on the Landing pages list.</p>}
        </div>
        <h2 className="pt-2 font-heading text-base font-bold">Page sections</h2>
        {sections.map((s, i) => (
          <details key={s.id} className={card}>
            <summary className="flex cursor-pointer items-center gap-1 font-semibold">
              <span className="mr-auto">{SECTION_KINDS[s.type].label}</span>
              <button type="button" className={icon} aria-label="Move up" disabled={i === 0} onClick={(e) => { e.preventDefault(); move(i, i - 1) }}><ArrowUp className="h-4 w-4" /></button>
              <button type="button" className={icon} aria-label="Move down" disabled={i === sections.length - 1} onClick={(e) => { e.preventDefault(); move(i, i + 1) }}><ArrowDown className="h-4 w-4" /></button>
              <button type="button" className={icon} aria-label="Delete section" onClick={async (e) => { e.preventDefault(); if (await confirmDialog({ title: "Delete this section?", description: "It leaves the page when you save.", confirmLabel: "Delete", tone: "danger" })) setSections(sections.filter((x) => x.id !== s.id)) }}><Trash2 className="h-4 w-4" /></button>
            </summary>
            <Fields fields={SECTION_KINDS[s.type].fields} value={s.props} products={products} categories={[]} onChange={(props) => setSections(sections.map((x) => (x.id === s.id ? { ...x, props } : x)))} />
          </details>
        ))}
        <div className="flex flex-wrap gap-2">
          {Object.entries(SECTION_KINDS).map(([type, k]) => (
            <Button key={type} size="sm" variant="secondary" onClick={() => setSections([...sections, newSection(type)])}>+ {k.label}</Button>
          ))}
        </div>
      </div>
      <div className="xl:sticky xl:top-20 xl:w-[390px] xl:shrink-0">
        <p className="mb-2 text-sm text-muted-foreground">Phone preview, updated when you save</p>
        <iframe key={version} src={`/l/${slug}`} title="Page preview" className="h-[75vh] w-full max-w-[390px] rounded-2xl border border-border bg-white" />
      </div>
    </div>
  )
}
