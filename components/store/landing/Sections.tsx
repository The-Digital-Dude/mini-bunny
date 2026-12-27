"use client"

import { useEffect, useState } from "react"
import { Baby, Banknote, Check, Clock, Gift, Heart, Leaf, Phone, RefreshCw, Shield, Star, Truck, X } from "lucide-react"
import type { Section, Words } from "@/lib/landing"
import type { LandingProduct } from "@/lib/landingServer"

export const card = "rounded-[var(--lp-r)] border border-[var(--c-line,#D4ECFD)] bg-white p-4 md:p-6 text-[#24303E]"
export const heading = "font-heading text-xl font-extrabold text-center mb-4 md:text-2xl"
export const button = "inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--c-pink,#C4336A)] px-8 text-base font-bold text-white disabled:opacity-50"
export const money = (n: number) => `৳${Math.round(n).toLocaleString()}`

const ICON: Record<string, any> = { Check, Truck, Shield, Heart, Star, Gift, Leaf, Baby, Clock, Refresh: RefreshCw, Money: Banknote, Phone }

/* eslint-disable @next/next/no-img-element */
const Pic = ({ src, alt = "", className = "w-full rounded-[var(--lp-r)]" }: { src: string; alt?: string; className?: string }) => <img src={src} alt={alt} loading="lazy" className={className} />

export function Video({ url, tall }: { url: string; tall?: boolean }) {
  const shape = tall ? "aspect-[9/16]" : "aspect-video"
  if (/\.mp4($|\?)/i.test(url)) return <video src={url} controls playsInline className={`w-full rounded-[var(--lp-r)] ${tall ? "aspect-[9/16] object-cover" : ""}`} />
  const yt = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1]
  const src = yt ? `https://www.youtube.com/embed/${yt}` : /facebook\.com|fb\.watch/.test(url) ? `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false` : ""
  return src ? <iframe src={src} title="Product video" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className={`${shape} w-full rounded-[var(--lp-r)] border-0`} /> : null
}

/** `ends` is typed as Bangladesh time. */
function Countdown({ ends }: { ends: string }) {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, new Date(`${ends}+06:00`).getTime() - Date.now()) || 0)
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [ends])
  if (!left) return null
  const s = Math.floor(left / 1000)
  return <p className="font-mono text-3xl font-bold text-[var(--c-pink,#C4336A)]">{[Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(" : ")}</p>
}

function BeforeAfter({ before, after, w }: { before: string; after: string; w: Words }) {
  const [at, setAt] = useState(50)
  return (
    <div className="relative overflow-hidden rounded-[var(--lp-r)]">
      <Pic src={after} alt={w.after} className="block w-full" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}><Pic src={before} alt={w.before} className="h-full w-full object-cover" /></div>
      <div aria-hidden className="absolute inset-y-0 w-0.5 bg-white" style={{ left: `${at}%` }} />
      <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label={`${w.before} / ${w.after}`} className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
      <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#24303E]">{w.before}</span>
      <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#24303E]">{w.after}</span>
    </div>
  )
}

const yesNo = (v: string) => (/^(yes|হ্যাঁ)$/i.test(v?.trim()) ? <Check aria-label="Yes" className="mx-auto h-5 w-5 text-[#1f7a4d]" /> : /^(no|না)$/i.test(v?.trim()) ? <X aria-label="No" className="mx-auto h-5 w-5 text-[#C4336A]" /> : v)

export type Ctx = { title: string; product: LandingProduct; price: number; stock: number; w: Words; button: string }

function body({ type, props: p }: Section, c: Ctx): React.ReactNode {
  const items: any[] = p.items ?? []
  const H = p.heading ? <h2 className={heading}>{p.heading}</h2> : null
  const cta = (text?: string) => <a href="#order" className={button}>{text || c.button}</a>
  switch (type) {
    case "hero": {
      const images = (p.images ?? []).map((i: any) => i.image).filter(Boolean)
      return (
        <div className="space-y-4 text-center">
          <h1 className="font-heading text-2xl font-extrabold leading-snug md:text-4xl">{p.headline || c.title}</h1>
          {p.sub && <p className="text-base opacity-80">{p.sub}</p>}
          {p.video && <Video url={p.video} />}
          <div className="flex snap-x gap-3 overflow-x-auto">
            {(images.length ? images : c.product.images).map((src: string) => <Pic key={src} src={src} alt={c.product.name} className="w-full shrink-0 snap-center rounded-[var(--lp-r)] object-cover" />)}
          </div>
          <p className="text-3xl font-extrabold text-[var(--c-pink,#C4336A)]">{money(c.price)}</p>
          {cta()}
        </div>
      )
    }
    case "urgency": {
      const low = Number(p.stockBelow) > 0 && c.stock > 0 && c.stock <= Number(p.stockBelow)
      return p.ends || low ? (
        <div className={`${card} text-center`}>
          {p.text && <p className="font-bold">{p.text}</p>}
          {p.ends && <Countdown ends={p.ends} />}
          {low && <p className="mt-1 font-bold text-[var(--c-pink,#C4336A)]">{c.w.left} {c.stock}{c.w.stockLeft}</p>}
        </div>
      ) : null
    }
    case "trust":
      return items.length ? <div className="grid grid-cols-2 gap-3">{items.map((x, i) => <div key={i} className={`${card} text-center`}><p className="font-bold">{x.title}</p><p className="text-sm opacity-80">{x.text}</p></div>)}</div> : null
    case "details":
      return p.text || p.image ? <div className={card}>{H}<p className="whitespace-pre-line">{p.text}</p>{p.image && <Pic src={p.image} alt={p.heading || c.product.name} className="mt-4 w-full rounded-[var(--lp-r)]" />}</div> : null
    case "benefits":
      return items.length ? <div className={card}>{H}<div className="space-y-3">{items.map((x, i) => <div key={i} className="flex gap-3"><Check aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-[var(--c-pink,#C4336A)]" /><div><p className="font-bold">{x.title}</p>{x.text && <p className="opacity-80">{x.text}</p>}</div></div>)}</div></div> : null
    case "faq":
      return items.length ? <div className={card}>{H}<div className="space-y-2">{items.map((x, i) => <details key={i} className="rounded-xl border border-[var(--c-line,#D4ECFD)] p-3"><summary className="cursor-pointer font-bold">{x.q}</summary><p className="mt-2 whitespace-pre-line">{x.a}</p></details>)}</div></div> : null
    case "reviews":
      return items.length ? <div className={card}>{H}<div className="space-y-4">{items.map((x, i) => <figure key={i}>{x.image && <Pic src={x.image} alt={x.name || ""} />}{x.text && <blockquote className="mt-2">{x.text}</blockquote>}{x.name && <figcaption className="text-sm font-bold">{x.name}</figcaption>}</figure>)}</div></div> : null
    case "slider": {
      const images = (p.images ?? []).filter((i: any) => i.image)
      return images.length ? <div>{H}<div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">{images.map((x: any, i: number) => <figure key={i} className="w-[80%] shrink-0 snap-center md:w-[45%]"><Pic src={x.image} alt={x.caption || c.product.name} />{x.caption && <figcaption className="mt-1 text-center text-sm font-bold">{x.caption}</figcaption>}</figure>)}</div></div> : null
    }
    case "reels": {
      const videos = items.filter((x) => x.url)
      return videos.length ? <div>{H}<div className="flex snap-x gap-3 overflow-x-auto pb-2">{videos.map((x, i) => <div key={i} className="w-[60%] shrink-0 snap-center md:w-[32%]"><Video url={x.url} tall /></div>)}</div></div> : null
    }
    case "beforeAfter":
      return p.before && p.after ? <div>{H}<BeforeAfter before={p.before} after={p.after} w={c.w} /></div> : null
    case "imageText":
      return p.image || p.text || p.heading ? (
        <div className={`${card} flex flex-col items-center gap-4 ${p.side === "Right" ? "md:flex-row-reverse" : "md:flex-row"}`}>
          {p.image && <Pic src={p.image} alt={p.heading || ""} className="w-full rounded-[var(--lp-r)] md:w-1/2" />}
          <div className="flex-1">{p.heading && <h2 className="font-heading text-xl font-extrabold">{p.heading}</h2>}<p className="mt-2 whitespace-pre-line">{p.text}</p></div>
        </div>
      ) : null
    case "compare":
      return p.rows?.length ? (
        <div className={card}>{H}
          <table className="w-full text-center text-sm">
            <thead><tr><th /><th className="p-2 text-[var(--c-pink,#C4336A)]">{p.ours}</th><th className="p-2">{p.theirs}</th></tr></thead>
            <tbody>{p.rows.map((r: any, i: number) => <tr key={i} className="border-t border-[var(--c-line,#D4ECFD)]"><th scope="row" className="p-2 text-left">{r.point}</th><td className="p-2 font-bold">{yesNo(r.ours)}</td><td className="p-2">{yesNo(r.theirs)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : null
    case "specs": {
      const rows = String(p.table || "").split("\n").filter((r) => r.trim()).map((r) => r.split("|").map((x) => x.trim()))
      return rows.length ? (
        <div className={`${card} overflow-x-auto`}>{H}
          <table className="w-full text-center text-sm"><tbody>{rows.map((r, i) => <tr key={i} className={`border-t border-[var(--c-line,#D4ECFD)] ${i === 0 ? "font-bold" : ""}`}>{r.map((x, j) => <td key={j} className="p-2">{x}</td>)}</tr>)}</tbody></table>
        </div>
      ) : null
    }
    case "box":
      return items.length ? <div className={card}>{H}<div className="grid grid-cols-3 gap-3">{items.map((x, i) => <div key={i} className="text-center">{x.image && <Pic src={x.image} alt={x.title || ""} className="aspect-square w-full rounded-xl object-cover" />}<p className="mt-1 text-sm font-bold">{x.title}</p></div>)}</div></div> : null
    case "features":
      return items.length ? <div>{H}<div className="grid grid-cols-2 gap-3 md:grid-cols-3">{items.map((x, i) => { const Icon = ICON[x.icon] ?? Check; return <div key={i} className={`${card} text-center`}><Icon aria-hidden className="mx-auto h-7 w-7 text-[var(--c-pink,#C4336A)]" /><p className="mt-2 font-bold">{x.title}</p>{x.text && <p className="text-sm opacity-80">{x.text}</p>}</div> })}</div></div> : null
    case "steps":
      return items.length ? <div className={card}>{H}<ol className="space-y-3">{items.map((x, i) => <li key={i} className="flex gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--c-pink,#C4336A)] font-bold text-white">{i + 1}</span><div><p className="font-bold">{x.title}</p><p className="opacity-80">{x.text}</p></div></li>)}</ol></div> : null
    case "delivery":
      return p.rows?.length ? <div className={card}>{H}<table className="w-full text-sm"><tbody>{p.rows.map((r: any, i: number) => <tr key={i} className="border-t border-[var(--c-line,#D4ECFD)]"><th scope="row" className="p-2 text-left">{r.area}</th><td className="p-2">{r.time}</td><td className="p-2 text-right font-bold">{r.charge}</td></tr>)}</tbody></table></div> : null
    case "button":
      return <div className="text-center">{cta(p.text)}{p.note && <p className="mt-2 text-sm opacity-80">{p.note}</p>}</div>
    case "callStrip":
      return p.phone ? <a href={`tel:${String(p.phone).replace(/[^\d+]/g, "")}`} className={`${card} flex items-center justify-center gap-3 font-bold`}><Phone aria-hidden className="h-5 w-5" />{p.heading} {p.phone}</a> : null
    case "heading":
      return p.text ? <div className="text-center"><h2 className="font-heading text-2xl font-extrabold md:text-3xl">{p.text}</h2>{p.sub && <p className="mt-1 opacity-80">{p.sub}</p>}</div> : null
    case "text":
      return p.text ? <p className={`whitespace-pre-line ${p.align === "Center" ? "text-center" : ""}`}>{p.text}</p> : null
    case "image": {
      if (!p.image) return null
      const link = /^(https?:\/\/|\/|#)/.test(p.link || "") ? p.link : ""
      return link ? <a href={link}><Pic src={p.image} /></a> : <Pic src={p.image} />
    }
    case "columns":
      return items.length ? <div className={`grid gap-3 ${p.count === "3" ? "grid-cols-3" : "grid-cols-2"}`}>{items.map((x, i) => <div key={i} className={`${card} !p-3 text-center`}>{x.image && <Pic src={x.image} alt={x.title || ""} className="mb-2 w-full rounded-xl" />}<p className="font-bold">{x.title}</p><p className="text-sm opacity-80">{x.text}</p></div>)}</div> : null
    case "divider":
      return <hr className="border-[var(--c-line,#D4ECFD)]" />
    case "spacer":
      return <div className={p.size === "Large" ? "h-20" : p.size === "Small" ? "h-4" : "h-10"} />
    default:
      return null
  }
}

/** One section with its own background, spacing and screen rules. While editing, a tap selects it. */
export function Block({ section, ctx, editing, selected, onSelect }: { section: Section; ctx: Ctx; editing?: boolean; selected?: boolean; onSelect?: (id: string) => void }) {
  const p = section.props
  const inner = body(section, ctx)
  if (!inner && !editing) return null
  const pad = p._pad === "Large" ? "p-8" : p._pad === "Small" ? "p-3" : p._pad === "None" ? "p-0" : p._bg ? "p-4" : ""
  const show = p._show === "Phones only" ? "md:hidden" : p._show === "Computers only" ? "hidden md:block" : ""
  return (
    <section
      id={`s-${section.id}`}
      className={`${show} ${pad} ${p._bg ? "rounded-[var(--lp-r)]" : ""} ${editing ? `cursor-pointer outline-offset-2 hover:outline hover:outline-2 ${selected ? "outline outline-2 outline-[#2563eb]" : ""}` : ""}`}
      style={{ background: p._bg || undefined, color: p._color || undefined }}
      onClickCapture={editing ? (e) => { e.preventDefault(); e.stopPropagation(); onSelect?.(section.id) } : undefined}
    >
      {inner ?? <p className="rounded-xl border border-dashed border-[var(--c-line,#D4ECFD)] p-4 text-center text-sm opacity-60">Empty section: tap to fill it in</p>}
    </section>
  )
}
