"use client"

import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { ArrowDown, ArrowUp, ChevronLeft, Copy, ExternalLink, Eye, EyeOff, GripVertical, Monitor, MoreVertical, Plus, Smartphone, Trash2 } from "lucide-react"
import { Fields } from "@/components/admin/ContentFields"
import { Button } from "@/components/admin/ui/Button"
import { controlClass, Field } from "@/components/admin/ui/Field"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import DesignPanel from "./DesignPanel"
import type { Design } from "@/lib/design"
import { dhakaToday, isShowing, newSection, SECTION_TYPES, type HomeSection } from "@/lib/homeLayout"
import { cn } from "@/lib/utils"

type Props = {
  initial: HomeSection[]
  products: { id: string; name: string; image: string; slug: string }[]
  categories: { slug: string; name: string; image: string }[]
  unpublished: boolean
  canUndo: boolean
  design: Design
}

const icon = "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"

const item = "flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium hover:bg-muted disabled:opacity-30"

function Thumb({ src }: { src: string }) {
  return src
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={src} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
    : <span aria-hidden className="h-10 w-10 shrink-0 rounded-lg bg-secondary" />
}

export default function HomeBuilder({ initial, products, categories, unpublished, canUndo, design }: Props) {
  const [tab, setTab] = useState<"sections" | "design">("sections")
  const [look, setLook] = useState(design)
  const [savedLook, setSavedLook] = useState(design)
  const [publishing, setPublishing] = useState(false)
  const [list, setList] = useState(initial)
  const [open, setOpen] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [drag, setDrag] = useState<number | null>(null)
  const [phone, setPhone] = useState(false)
  const [view, setView] = useState<"edit" | "preview">("edit") // small screens show one at a time
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved")
  const [pending, setPending] = useState(unpublished)
  const [busy, setBusy] = useState(false)
  const [undo, setUndo] = useState(canUndo)
  const frame = useRef<HTMLIFrameElement>(null)
  const edited = useRef(false)
  const queue = useRef<Promise<boolean>>(Promise.resolve(true))
  const latest = useRef(list)
  latest.current = list

  // the preview redraws from this, straight away; saving the draft follows behind
  const selected = useRef(open)
  selected.current = open
  const send = () => frame.current?.contentWindow?.postMessage({ type: "home-layout", layout: latest.current, selected: selected.current }, window.location.origin)
  useEffect(() => { send() }, [list, open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // what was done on the preview itself: clicked, dragged or typed over
    const ready = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return
      const { type, id, key, value, target } = e.data || {}
      const all = latest.current
      const section = all.find((s) => s.id === id)
      if (type === "home-preview-ready") send()
      if (type === "home-select" && section) { setOpen(id); setAdding(false) }
      if (type === "home-text" && section && ["heading", "eyebrow", "text", "button", "giftTitle", "giftText"].includes(key) && typeof value === "string") {
        latest.current = all.map((s) => (s.id === id ? { ...s, props: { ...s.props, [key]: value.slice(0, 2000) } } : s))
        change(latest.current)
      }
      if (type === "home-move" && section) {
        const next = all.filter((s) => s.id !== id)
        const at = next.findIndex((s) => s.id === target)
        if (at < 0) return
        // dropping onto a later section lands after it, onto an earlier one before it
        next.splice(all.indexOf(section) < all.findIndex((s) => s.id === target) ? at + 1 : at, 0, section)
        latest.current = next
        change(next)
      }
    }
    window.addEventListener("message", ready)
    return () => window.removeEventListener("message", ready)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // the design is previewed on the real shop, header and footer included
  const latestLook = useRef(look)
  latestLook.current = look
  const sendLook = () => frame.current?.contentWindow?.postMessage({ type: "design", design: latestLook.current }, window.location.origin)
  useEffect(() => { sendLook() }, [look]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const ready = (e: MessageEvent) => e.origin === window.location.origin && e.source === frame.current?.contentWindow && e.data?.type === "design-ready" && sendLook()
    window.addEventListener("message", ready)
    return () => window.removeEventListener("message", ready)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function publishLook() {
    if (!(await confirmDialog({ title: "Publish this design?", description: "The whole shop changes right away.", confirmLabel: "Publish" }))) return
    setPublishing(true)
    const res = await fetch("/api/admin/design", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(look) }).catch(() => null)
    setPublishing(false)
    if (!res?.ok) return toast.error("Could not publish the design")
    setSavedLook(look)
    toast.success("Published. Your shop has the new look.")
  }

  const change = (next: HomeSection[]) => {
    edited.current = true
    setStatus("saving")
    setPending(true)
    setList(next)
  }
  const patch = (id: string, part: Partial<HomeSection>) => change(list.map((s) => (s.id === id ? { ...s, ...part } : s)))
  const move = (from: number, to: number) => {
    if (to < 0 || to >= list.length || from === to) return
    const next = [...list]
    next.splice(to, 0, ...next.splice(from, 1))
    change(next)
  }

  // saves run one after another, so an older one can never overwrite a newer one
  const saveDraft = () => {
    edited.current = false
    queue.current = queue.current.then(async () => {
      const res = await fetch("/api/admin/home-layout", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(latest.current) }).catch(() => null)
      if (!res?.ok) {
        edited.current = true
        setStatus("error")
        return false
      }
      setStatus("saved")
      return true
    })
    return queue.current
  }

  useEffect(() => {
    if (!edited.current) return
    const timer = setTimeout(saveDraft, 900)
    return () => clearTimeout(timer)
  }, [list]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => status !== "saved" && e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [status])

  const show = (id: string) => frame.current?.contentDocument?.querySelector(`[data-section="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" })

  async function act(action: "publish" | "discard" | "undo") {
    const ask = {
      publish: { title: "Publish this homepage?", description: "Shoppers see it right away.", confirmLabel: "Publish" },
      discard: { title: "Discard your changes?", description: "The draft goes back to what shoppers see now.", confirmLabel: "Discard", tone: "danger" as const },
      undo: { title: "Undo the last publish?", description: "Shoppers get the earlier homepage back, and the draft is reset to it.", confirmLabel: "Undo publish", tone: "danger" as const },
    }[action]
    if (!(await confirmDialog(ask))) return
    setBusy(true)
    if (action === "publish" && !(await saveDraft())) {
      setBusy(false)
      return toast.error("Could not save the draft, so nothing was published")
    }
    await queue.current
    const res = await fetch("/api/admin/home-layout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) })
    setBusy(false)
    if (!res.ok) return toast.error((await res.json().catch(() => ({}))).error || "That did not work")
    if (action === "publish") {
      setPending(false)
      setUndo(true)
      return toast.success("Published. Your homepage is updated.")
    }
    edited.current = false
    window.location.reload()
  }

  // the products the open section is showing, read off the preview
  const [showing, setShowing] = useState<string[]>([])
  useEffect(() => {
    setShowing([])
    if (!open) return
    const read = () => {
      const links = frame.current?.contentDocument?.querySelectorAll(`[data-section="${open}"] a[href^="/shop/"]`) ?? []
      const ids = Array.from(new Set(Array.from(links, (a) => products.find((p) => `/shop/${p.slug}` === a.getAttribute("href"))?.id).filter(Boolean) as string[]))
      setShowing((old) => (old.join() === ids.join() ? old : ids))
    }
    read()
    const timer = setInterval(read, 700)
    return () => clearInterval(timer)
  }, [open, products])

  const current = list.find((s) => s.id === open)
  const meta = current && SECTION_TYPES[current.type]
  const title = (s: HomeSection) => (s.type === "categoryRow" ? categories.find((c) => c.slug === s.props.slug)?.name : s.props.heading) || ""
  const picture = (s: HomeSection): string => {
    const p = s.props
    const listed = [...(p.slides ?? []), ...(p.items ?? [])]
    return p.image || listed.find((x: any) => x.image)?.image || categories.find((c) => c.slug === (p.slug || listed.find((x: any) => x.slug)?.slug))?.image
      || products.find((x) => x.id === listed.find((i: any) => i.productId)?.productId)?.image || p.giftImage || ""
  }
  const note = (s: HomeSection) =>
    s.hidden ? "Hidden" : s.from && dhakaToday() < s.from ? `Starts ${s.from}` : !isShowing(s) ? "Ended" : s.device ? `${s.device === "phone" ? "Phones" : "Computers"} only` : ""

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {(["sections", "design"] as const).map((t) => (
          <Button key={t} size="sm" variant={tab === t ? "primary" : "secondary"} onClick={() => setTab(t)}>{t === "sections" ? "Homepage sections" : "Design"}</Button>
        ))}
      </div>
      {tab === "sections" && <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3 shadow-bunny-soft">
        <p aria-live="polite" className={cn("mr-auto text-sm", status === "error" ? "font-semibold text-danger" : "text-muted-foreground")}>
          {status === "saving" ? "Saving draft…" : status === "error" ? "Draft not saved" : pending ? "Draft saved, not published yet" : "Up to date"}
        </p>
        {status === "error" && <Button size="sm" variant="secondary" onClick={saveDraft}>Try again</Button>}
        {undo && <Button size="sm" variant="ghost" disabled={busy} onClick={() => act("undo")}>Undo publish</Button>}
        {pending && <Button size="sm" variant="secondary" disabled={busy} onClick={() => act("discard")}>Discard</Button>}
        <Button size="sm" loading={busy} disabled={!pending} onClick={() => act("publish")}>Publish</Button>
      </div>}

      <div className="flex gap-2 lg:hidden">
        {(["edit", "preview"] as const).map((v) => (
          <Button key={v} size="sm" variant={view === v ? "primary" : "secondary"} onClick={() => setView(v)}>{v === "edit" ? "Settings" : "Preview"}</Button>
        ))}
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className={cn("w-full space-y-2 lg:w-80 lg:shrink-0 xl:w-96", view === "preview" && "hidden lg:block")}>
          {tab === "design" ? (
            <DesignPanel value={look} onChange={setLook} saved={savedLook} busy={publishing} onPublish={publishLook} />
          ) : current && meta ? (
            <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft">
              <button type="button" onClick={() => setOpen(null)} className="flex min-h-10 items-center gap-1 text-sm font-semibold text-muted-foreground"><ChevronLeft className="h-4 w-4" />All sections</button>
              <div>
                <h2 className="font-heading text-base font-bold">{meta.label}</h2>
                <p className="text-xs text-muted-foreground">{meta.help}</p>
              </div>
              <Fields showing={showing} fields={meta.fields} value={current.props} products={products} categories={categories} onChange={(props) => patch(current.id, { props })} />
              <div className="space-y-3 border-t border-border pt-4">
                <p className="text-sm font-bold">Look</p>
                <Field label="Background">
                  <select className={controlClass} value={current.bg || ""} onChange={(e) => patch(current.id, { bg: e.target.value as HomeSection["bg"] })}>
                    <option value="">Standard</option><option value="white">White</option><option value="blue">Soft blue</option><option value="pink">Soft pink</option>
                  </select>
                </Field>
                <Field label="Spacing">
                  <select className={controlClass} value={current.space || ""} onChange={(e) => patch(current.id, { space: e.target.value as HomeSection["space"] })}>
                    <option value="">Normal</option><option value="none">None</option><option value="large">Roomy</option>
                  </select>
                </Field>
                <Field label="Show on">
                  <select className={controlClass} value={current.device || ""} onChange={(e) => patch(current.id, { device: e.target.value as HomeSection["device"] })}>
                    <option value="">Phones and computers</option><option value="phone">Phones only</option><option value="desktop">Computers only</option>
                  </select>
                </Field>
              </div>
              <div className="space-y-3 border-t border-border pt-4">
                <p className="text-sm font-bold">Schedule</p>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="From"><input type="date" className={controlClass} value={current.from || ""} onChange={(e) => patch(current.id, { from: e.target.value })} /></Field>
                  <Field label="Until"><input type="date" className={controlClass} value={current.to || ""} onChange={(e) => patch(current.id, { to: e.target.value })} /></Field>
                </div>
                <p className="text-xs text-muted-foreground">Bangladesh dates, both days included. Leave empty to show always. The site can take up to 5 minutes to follow.</p>
              </div>
            </div>
          ) : (
            <>
              <ul className="space-y-2">
                {list.map((s, i) => (
                  <li key={s.id} draggable onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)} onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); if (drag !== null) move(drag, i); setDrag(null) }}
                    className={cn("flex items-center gap-1.5 rounded-xl border border-border bg-card p-1.5 shadow-bunny-soft", drag === i && "opacity-50")}>
                    <GripVertical aria-hidden className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground" />
                    <button type="button" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left" onClick={() => { setOpen(s.id); show(s.id) }}>
                      <Thumb src={picture(s)} />
                      <span className="min-w-0">
                        <span className={cn("block truncate text-sm font-semibold", s.hidden && "text-muted-foreground line-through")}>{SECTION_TYPES[s.type].label}</span>
                        <span className="block truncate text-xs text-muted-foreground">{[title(s), note(s)].filter(Boolean).join(" · ")}</span>
                      </span>
                    </button>
                    <button type="button" className={icon} aria-label={s.hidden ? "Show" : "Hide"} onClick={() => patch(s.id, { hidden: !s.hidden })}>{s.hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                    <details className="relative" onClick={(e) => (e.target as HTMLElement).closest("[data-act]") && e.currentTarget.removeAttribute("open")}
                      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && e.currentTarget.removeAttribute("open")}>
                      <summary className={cn(icon, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")} aria-label="More actions"><MoreVertical className="h-4 w-4" /></summary>
                      <div className="absolute right-0 top-11 z-30 w-40 rounded-xl border border-border bg-card p-1 shadow-lg">
                        <button type="button" data-act className={item} disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp className="h-4 w-4" />Move up</button>
                        <button type="button" data-act className={item} disabled={i === list.length - 1} onClick={() => move(i, i + 1)}><ArrowDown className="h-4 w-4" />Move down</button>
                        <button type="button" data-act className={item} disabled={list.length >= 40}
                          onClick={() => change([...list.slice(0, i + 1), { ...structuredClone(s), id: newSection(s.type).id }, ...list.slice(i + 1)])}><Copy className="h-4 w-4" />Duplicate</button>
                        <button type="button" data-act className={cn(item, "text-danger")} onClick={async () => {
                          if (await confirmDialog({ title: `Delete "${SECTION_TYPES[s.type].label}"?`, description: "Hide it instead if you may want it back.", confirmLabel: "Delete", tone: "danger" })) change(latest.current.filter((x) => x.id !== s.id))
                        }}><Trash2 className="h-4 w-4" />Delete</button>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
              {adding ? (
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-border bg-card p-3">
                  {Object.entries(SECTION_TYPES).map(([type, t]) => (
                    <button key={type} type="button" className="min-h-11 rounded-xl border border-border px-3 py-2 text-left text-sm font-medium hover:bg-secondary"
                      onClick={() => { const s = newSection(type); change([...list, s]); setAdding(false); setOpen(s.id); setTimeout(() => show(s.id), 300) }}>{t.label}</button>
                  ))}
                  <Button variant="ghost" size="sm" className="col-span-2" onClick={() => setAdding(false)}>Cancel</Button>
                </div>
              ) : (
                <Button variant="secondary" className="w-full" disabled={list.length >= 40} onClick={() => setAdding(true)}><Plus className="h-4 w-4" />Add section</Button>
              )}
            </>
          )}
        </div>

        <div className={cn("min-w-0 flex-1 lg:sticky lg:top-20", view === "edit" && "hidden lg:block")}>
          <div className="mb-2 flex items-center gap-1">
            <button type="button" className={cn(icon, !phone && "bg-secondary text-primary")} aria-label="Computer preview" aria-pressed={!phone} onClick={() => setPhone(false)}><Monitor className="h-4 w-4" /></button>
            <button type="button" className={cn(icon, phone && "bg-secondary text-primary")} aria-label="Phone preview" aria-pressed={phone} onClick={() => setPhone(true)}><Smartphone className="h-4 w-4" /></button>
            <a href={tab === "design" ? "/" : "/preview/home"} target="_blank" rel="noreferrer" className="ml-auto flex min-h-10 items-center gap-1 text-sm font-medium text-bunny-blue">Open full preview<ExternalLink className="h-3.5 w-3.5" /></a>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-muted">
            <ScaledFrame frameRef={frame} width={phone ? 390 : 1280} src={tab === "design" ? "/" : "/preview/home"} />
          </div>
        </div>
      </div>
    </div>
  )
}

/** The real page at a phone or computer width, shrunk to fit the space. */
function ScaledFrame({ frameRef, width, src }: { frameRef: React.RefObject<HTMLIFrameElement>; width: number; src: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.5)
  const [height, setHeight] = useState(640)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => {
      if (!el.clientWidth) return
      setScale(Math.min(1, el.clientWidth / width))
      setHeight(el.clientHeight)
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => watch.disconnect()
  }, [width])
  return (
    <div ref={box} className="relative h-[calc(100vh-13rem)] min-h-[420px] w-full overflow-hidden">
      <iframe ref={frameRef} src={src} title="Shop preview" className="absolute left-1/2 top-0 origin-top bg-white"
        style={{ width, height: height / scale, transform: `translateX(-50%) scale(${scale})` }} />
    </div>
  )
}
