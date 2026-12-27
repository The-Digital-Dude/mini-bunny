"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { ArrowDown, ArrowLeft, ArrowUp, Copy, ExternalLink, GripVertical, Monitor, Redo2, Smartphone, Trash2, Undo2 } from "lucide-react"
import { Fields } from "@/components/admin/ContentFields"
import { Button } from "@/components/admin/ui/Button"
import { controlClass } from "@/components/admin/ui/Field"
import { DESIGN_FIELDS, FORM_FIELDS, newSection, OFFER_FIELDS, POPUP_FIELDS, SECTION_KINDS, SETTING_FIELDS, STYLE_FIELDS, type Landing, type Section } from "@/lib/landing"
import type { Field } from "@/lib/siteContent"

const card = "space-y-3 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft"
const icon = "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-30"
const TABS = ["Sections", "Design", "Offers", "Order form", "Pop-ups and ads", "Settings"] as const

export default function LandingEditor({ slug, initial, products, others }: { slug: string; initial: Landing; products: { id: string; name: string }[]; others: string[] }) {
  const [history, setHistory] = useState({ past: [] as Landing[], page: initial, future: [] as Landing[] })
  const [saved, setSaved] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)
  const [tab, setTab] = useState<(typeof TABS)[number]>("Sections")
  const [selected, setSelected] = useState("")
  const [device, setDevice] = useState<"phone" | "computer">("phone")
  const [dragging, setDragging] = useState<number | null>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [boxWidth, setBoxWidth] = useState(390)
  const last = useRef(0)
  const page = history.page
  const changed = JSON.stringify(page) !== JSON.stringify(saved)

  // typing is one undo step, not one per letter
  const setPage = useCallback((next: Landing) => {
    const quick = Date.now() - last.current < 700
    last.current = Date.now()
    setHistory((h) => ({ past: quick && h.past.length ? h.past : [...h.past.slice(-49), h.page], page: next, future: [] }))
  }, [])
  const undo = () => { last.current = 0; setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), page: h.past[h.past.length - 1], future: [h.page, ...h.future] } : h)) }
  const redo = () => { last.current = 0; setHistory((h) => (h.future.length ? { past: [...h.past, h.page], page: h.future[0], future: h.future.slice(1) } : h)) }

  const tell = useCallback(() => frame.current?.contentWindow?.postMessage({ type: "lp-page", page, selected }, window.location.origin), [page, selected])
  useEffect(() => { tell() }, [tell])
  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return
      if (e.data?.type === "lp-ready") tell()
      if (e.data?.type === "lp-select") { setTab("Sections"); setSelected(e.data.id) }
    }
    window.addEventListener("message", listen)
    return () => window.removeEventListener("message", listen)
  }, [tell])
  useEffect(() => {
    if (!changed) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [changed])
  useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new ResizeObserver(() => setBoxWidth(el.clientWidth))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  async function save() {
    setBusy(true)
    const res = await fetch("/api/admin/landing", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, page }) }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return toast.error((await res?.json().catch(() => null))?.error || "Could not save")
    // the preview loads products when it opens, so reopen it when they change
    const ids = (p: Landing) => [p.productId, p.bumpId, p.upsellId, p.popups, ...p.extras.map((x) => x?.productId)].join()
    if (ids(page) !== ids(saved)) setVersion((v) => v + 1)
    setSaved(page)
    toast.success(page.published === "Live" ? "Saved. The page is live." : "Saved as a draft.")
  }

  const sections = page.sections
  const setSections = (next: Section[]) => setPage({ ...page, sections: next })
  const move = (from: number, to: number) => {
    if (to < 0 || to >= sections.length) return
    last.current = 0
    const next = [...sections]
    next.splice(to, 0, ...next.splice(from, 1))
    setSections(next)
  }
  const add = (type: string) => {
    if (!type) return
    last.current = 0
    const s = newSection(type)
    const at = sections.findIndex((x) => x.id === selected)
    const next = [...sections]
    next.splice(at < 0 ? next.length : at + 1, 0, s)
    setSections(next)
    setSelected(s.id)
  }
  const current = sections.find((s) => s.id === selected)
  const change = (props: any) => setSections(sections.map((x) => (x.id === selected ? { ...x, props } : x)))
  const fields = (list: Field[]) => <Fields fields={list} value={page} products={products} categories={[]} onChange={setPage} />
  const groups = [...new Set(Object.values(SECTION_KINDS).map((k) => k.group))]
  const scale = device === "computer" ? Math.min(1, boxWidth / 1200) : 1

  return (
    <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
      <div className="min-w-0 space-y-3 xl:w-[420px] xl:shrink-0">
        <div className="sticky top-0 z-20 flex flex-wrap items-center gap-1 rounded-2xl border border-border bg-card p-3 shadow-bunny-soft">
          <p aria-live="polite" className="mr-auto text-sm text-muted-foreground">{changed ? "Not saved" : page.published === "Live" ? "Live" : "Draft"}</p>
          <button type="button" className={icon} aria-label="Undo" disabled={!history.past.length} onClick={undo}><Undo2 className="h-4 w-4" /></button>
          <button type="button" className={icon} aria-label="Redo" disabled={!history.future.length} onClick={redo}><Redo2 className="h-4 w-4" /></button>
          <a href={`/l/${slug}`} target="_blank" rel="noreferrer" className={icon} aria-label="Open the page"><ExternalLink className="h-4 w-4" /></a>
          <Button size="sm" loading={busy} disabled={!changed} onClick={save}>Save</Button>
        </div>
        <div className="flex flex-wrap gap-1">
          {TABS.map((x) => <button key={x} type="button" aria-pressed={tab === x} onClick={() => setTab(x)} className={`min-h-10 rounded-xl border px-3 text-sm font-medium ${tab === x ? "border-primary bg-secondary text-primary" : "border-border"}`}>{x}</button>)}
        </div>

        {tab === "Sections" && current && (
          <div className={card}>
            <div className="flex items-center gap-2">
              <button type="button" className={icon} aria-label="Back to all sections" onClick={() => setSelected("")}><ArrowLeft className="h-4 w-4" /></button>
              <h2 className="font-heading text-base font-bold">{SECTION_KINDS[current.type].label}</h2>
            </div>
            <Fields key={current.id} fields={SECTION_KINDS[current.type].fields} value={current.props} products={products} categories={[]} onChange={change} />
            <details>
              <summary className="min-h-10 cursor-pointer py-2 text-sm font-semibold">Look of this section</summary>
              <Fields fields={STYLE_FIELDS} value={current.props} products={products} categories={[]} onChange={change} />
            </details>
          </div>
        )}
        {tab === "Sections" && !current && (
          <div className={card}>
            <p className="text-sm text-muted-foreground">Tap a section here or in the preview to edit it. Drag to reorder.</p>
            {sections.map((s, i) => (
              <div key={s.id} draggable onDragStart={() => setDragging(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragging !== null) move(dragging, i); setDragging(null) }} className="flex items-center rounded-xl border border-border">
                <GripVertical aria-hidden className="ml-2 h-4 w-4 shrink-0 cursor-grab text-muted-foreground" />
                <button type="button" className="min-h-11 min-w-0 flex-1 truncate px-2 text-left text-sm font-medium" onClick={() => setSelected(s.id)}>{s.props.heading || s.props.headline || SECTION_KINDS[s.type].label}</button>
                <button type="button" className={icon} aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp className="h-4 w-4" /></button>
                <button type="button" className={icon} aria-label="Move down" disabled={i === sections.length - 1} onClick={() => move(i, i + 1)}><ArrowDown className="h-4 w-4" /></button>
                <button type="button" className={icon} aria-label="Copy section" onClick={() => { last.current = 0; setSections([...sections.slice(0, i + 1), newSection(s.type, structuredClone(s.props)), ...sections.slice(i + 1)]) }}><Copy className="h-4 w-4" /></button>
                <button type="button" className={icon} aria-label="Delete section" onClick={() => { last.current = 0; setSections(sections.filter((x) => x.id !== s.id)); toast("Section deleted. Undo brings it back.") }}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        )}
        {tab === "Sections" && (
          <select aria-label="Add a section" className={controlClass} value="" onChange={(e) => add(e.target.value)}>
            <option value="">+ Add a section…</option>
            {groups.map((g) => <optgroup key={g} label={g}>{Object.entries(SECTION_KINDS).filter(([, k]) => k.group === g).map(([type, k]) => <option key={type} value={type}>{k.label}</option>)}</optgroup>)}
          </select>
        )}
        {tab === "Design" && <div className={card}>{fields(DESIGN_FIELDS)}</div>}
        {tab === "Offers" && <div className={card}>{fields(OFFER_FIELDS)}</div>}
        {tab === "Order form" && <div className={card}>{fields(FORM_FIELDS)}<p className="text-sm text-muted-foreground">Name, phone, district and address are always asked.</p></div>}
        {tab === "Pop-ups and ads" && <div className={card}>{fields(POPUP_FIELDS)}</div>}
        {tab === "Settings" && (
          <div className={card}>
            {fields([...SETTING_FIELDS, { key: "testWith", label: "Test against another page (optional)", type: "select", options: others }])}
            {page.testWith && <p className="text-sm text-muted-foreground">Use <b>/go/{slug}</b> in your ads: half the visitors see this page and half see /l/{page.testWith}. Both must be Live.</p>}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 xl:sticky xl:top-4">
        <div className="mb-2 flex items-center justify-center gap-1">
          <button type="button" className={`${icon} ${device === "phone" ? "bg-secondary text-primary" : ""}`} aria-label="Phone preview" aria-pressed={device === "phone"} onClick={() => setDevice("phone")}><Smartphone className="h-4 w-4" /></button>
          <button type="button" className={`${icon} ${device === "computer" ? "bg-secondary text-primary" : ""}`} aria-label="Computer preview" aria-pressed={device === "computer"} onClick={() => setDevice("computer")}><Monitor className="h-4 w-4" /></button>
        </div>
        <div ref={box} className="h-[78vh] overflow-hidden">
          <iframe key={version} ref={frame} src={`/preview/landing/${slug}`} title="Page preview"
            className="mx-auto block rounded-2xl border border-border bg-white"
            style={device === "phone" ? { width: 390, maxWidth: "100%", height: "78vh" } : { width: 1200, height: `${78 / scale}vh`, transform: `scale(${scale})`, transformOrigin: "top left" }} />
        </div>
      </div>
    </div>
  )
}
