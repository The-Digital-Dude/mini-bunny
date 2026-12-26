"use client"

import { useEffect, useRef, useState } from "react"
import { advanceFor, offersOf, WORDS, type Landing } from "@/lib/landing"
import type { LandingProduct } from "@/lib/landingServer"
import { ALL_DISTRICTS } from "@/lib/bangladeshAddress"
import { trackInitiateCheckout, trackPurchase, trackViewContent } from "@/lib/analytics"
import BuyerPhotos from "@/components/store/BuyerPhotos"
import type { PhotoReview } from "@/lib/photoReviews"

type Props = { slug: string; page: Landing; product: LandingProduct; bump: LandingProduct | null; preview: boolean; bkash: string; nagad: string; reviews?: PhotoReview[] }

const input = "w-full min-h-12 rounded-xl border border-[var(--c-line,#D4ECFD)] bg-white px-4 text-base text-[#24303E]"
const card = "rounded-2xl border border-[var(--c-line,#D4ECFD)] bg-white p-4 md:p-6"
const heading = "font-heading text-xl font-extrabold text-center mb-4 md:text-2xl"
const button = "inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--c-pink,#C4336A)] px-8 text-base font-bold text-white disabled:opacity-50"
const money = (n: number) => `৳${Math.round(n).toLocaleString()}`

function Video({ url }: { url: string }) {
  if (/\.mp4($|\?)/i.test(url)) return <video src={url} controls playsInline className="w-full rounded-2xl" />
  const yt = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1]
  const src = yt ? `https://www.youtube.com/embed/${yt}` : /facebook\.com|fb\.watch/.test(url) ? `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false` : ""
  return src ? <iframe src={src} title="Product video" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="aspect-video w-full rounded-2xl border-0" /> : null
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
  const parts = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
  return <p className="font-mono text-3xl font-bold text-[var(--c-pink,#C4336A)]">{parts.map((n) => String(n).padStart(2, "0")).join(" : ")}</p>
}

export default function LandingPage({ slug, page, product, bump, preview, bkash, nagad, reviews = [] }: Props) {
  const w = WORDS[page.lang === "English" ? "English" : "Bangla"]
  const offers = offersOf(page)
  const firstInStock = product.variants.find((v) => v.stock > 0)
  const [offer, setOffer] = useState(() => Math.max(0, offers.findIndex((o) => o.best)))
  const [picked, setPicked] = useState<string[]>([])
  const [form, setForm] = useState({ name: "", phone: "", district: "", address: "", trx: "", method: "BKASH" })
  const [addBump, setAddBump] = useState(false)
  const [shipping, setShipping] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState<{ orderNumber: string; total: number } | null>(null)
  const session = useRef("")
  const started = useRef(false)

  const qty = offers[offer]?.qty ?? 1
  const variants = Array.from({ length: qty }, (_, i) => picked[i] || firstInStock?.id || product.variants[0].id)
  const first = product.variants.find((v) => v.id === variants[0])!
  const bumpOk = !!bump && Number(page.bumpPrice) > 0 && bump.variants.some((v) => v.stock > 0)
  const mainTotal = offers[offer]?.price ?? first.price
  const subtotal = mainTotal + (addBump && bumpOk ? Number(page.bumpPrice) : 0)
  const free = !!offers[offer]?.freeDelivery
  const delivery = free ? 0 : shipping
  const total = subtotal + (delivery ?? 0)
  const advance = form.district || page.advance === "Fixed amount" ? advanceFor(page, delivery ?? 0, total) : 0
  const stock = product.variants.reduce((n, v) => n + Math.max(0, v.stock), 0)

  const send = (body: object) => fetch("/api/store/landing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, sessionId: session.current, ...body }) })

  useEffect(() => {
    const key = `lp_${slug}`
    session.current = sessionStorage.getItem(key) || Math.random().toString(36).slice(2) + Date.now().toString(36)
    const seen = !!sessionStorage.getItem(key)
    sessionStorage.setItem(key, session.current)
    if (preview) return
    if (!seen) send({ action: "view" }).catch(() => {})
    trackViewContent({ id: product.id, name: product.name, price: mainTotal })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setShipping(null)
    if (!form.district || free) return
    const q = new URLSearchParams({ district: form.district, subtotal: String(subtotal), qty: String(qty) })
    let live = true
    fetch(`/api/store/shipping-estimate?${q}`).then((r) => r.json()).then((d) => live && typeof d.charge === "number" && setShipping(d.charge)).catch(() => {})
    return () => { live = false }
  }, [form.district, subtotal, qty, free])

  // keep the number as soon as it is complete, so an unfinished order can be followed up
  useEffect(() => {
    if (preview || done || !/^01[3-9]\d{8}$/.test(form.phone)) return
    const timer = setTimeout(() => send({ action: "lead", phone: form.phone, name: form.name, offer, variants, bump: addBump }).catch(() => {}), 1500)
    return () => clearTimeout(timer)
  }, [form.phone, form.name, offer, addBump, picked]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (part: Partial<typeof form>) => {
    if (!started.current && !preview) {
      started.current = true
      trackInitiateCheckout(total, [{ productId: product.id, quantity: qty }])
    }
    setError("")
    setForm((f) => ({ ...f, ...part }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (preview) return setError("This page is a draft. Set it to Live to take orders.")
    if (!/^01[3-9]\d{8}$/.test(form.phone)) return setError(w.badPhone)
    if (!form.name.trim() || !form.district || form.address.trim().length < 5) return setError(w.fill)
    setBusy(true)
    const res = await send({ action: "order", ...form, offer, variants, bump: addBump }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError((page.lang === "English" && data?.error) || w.failed + (data?.error ? ` (${data.error})` : ""))
    trackPurchase({ id: data.orderId, orderNumber: data.orderNumber, total: data.total, items: variants.map(() => ({ productId: product.id, name: product.name, price: mainTotal / qty, quantity: 1 })) })
    setDone(data)
    window.scrollTo({ top: 0 })
  }

  if (done)
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center text-[var(--c-navy,#0D4478)]">
        <h1 className="font-heading text-2xl font-extrabold">{w.thanks}</h1>
        <p className="mt-4 text-lg">{w.number}: <strong>{done.orderNumber}</strong></p>
        <p className="mt-1 text-lg">{w.total}: <strong>{money(done.total)}</strong></p>
      </div>
    )

  const cta = <a href="#order" className={button}>{page.button || w.order}</a>
  const digits = (s: string) => s.replace(/\D/g, "")
  const wa = digits(page.whatsapp).replace(/^0/, "880")

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 pb-28 pt-4 text-[var(--c-navy,#0D4478)]">
      {page.sections.map(({ id, type, props: p }) => {
        const items: any[] = p.items ?? []
        if (type === "hero") {
          const images = (p.images ?? []).map((i: any) => i.image).filter(Boolean)
          return (
            <section key={id} className="space-y-4 text-center">
              <h1 className="font-heading text-2xl font-extrabold leading-snug md:text-4xl">{p.headline || page.title}</h1>
              {p.sub && <p className="text-base text-[#55636F]">{p.sub}</p>}
              {p.video && <Video url={p.video} />}
              <div className="flex snap-x gap-3 overflow-x-auto">
                {(images.length ? images : product.images).map((src: string) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={src} src={src} alt={product.name} className="w-full shrink-0 snap-center rounded-2xl object-cover" />
                ))}
              </div>
              <p className="text-3xl font-extrabold text-[var(--c-pink,#C4336A)]">{money(mainTotal)}</p>
              {cta}
            </section>
          )
        }
        if (type === "urgency") {
          const low = Number(p.stockBelow) > 0 && stock > 0 && stock <= Number(p.stockBelow)
          return (p.ends || low) ? (
            <section key={id} className={`${card} text-center`}>
              {p.text && <p className="font-bold">{p.text}</p>}
              {p.ends && <Countdown ends={p.ends} />}
              {low && <p className="mt-1 font-bold text-[var(--c-pink,#C4336A)]">{w.left} {stock}{w.stockLeft}</p>}
            </section>
          ) : null
        }
        if (type === "trust")
          return items.length ? (
            <section key={id} className="grid grid-cols-2 gap-3">
              {items.map((x, i) => <div key={i} className={`${card} text-center`}><p className="font-bold">{x.title}</p><p className="text-sm text-[#55636F]">{x.text}</p></div>)}
            </section>
          ) : null
        if (type === "details")
          return p.text || p.image ? (
            <section key={id} className={card}>
              {p.heading && <h2 className={heading}>{p.heading}</h2>}
              <p className="whitespace-pre-line text-[#24303E]">{p.text}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.image && <img src={p.image} alt={p.heading || product.name} className="mt-4 w-full rounded-xl" />}
            </section>
          ) : null
        if (!items.length) return null
        return (
          <section key={id} className={card}>
            {p.heading && <h2 className={heading}>{p.heading}</h2>}
            <div className="space-y-3">
              {items.map((x, i) =>
                type === "faq" ? (
                  <details key={i} className="rounded-xl border border-[var(--c-line,#D4ECFD)] p-3"><summary className="cursor-pointer font-bold">{x.q}</summary><p className="mt-2 whitespace-pre-line text-[#24303E]">{x.a}</p></details>
                ) : type === "reviews" ? (
                  <figure key={i}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.image && <img src={x.image} alt={x.name || ""} className="w-full rounded-xl" />}
                    {x.text && <blockquote className="mt-2 text-[#24303E]">{x.text}</blockquote>}
                    {x.name && <figcaption className="text-sm font-bold">{x.name}</figcaption>}
                  </figure>
                ) : (
                  <div key={i} className="flex gap-3"><span aria-hidden className="font-bold text-[var(--c-pink,#C4336A)]">✓</span><div><p className="font-bold">{x.title}</p>{x.text && <p className="text-[#55636F]">{x.text}</p>}</div></div>
                ),
              )}
            </div>
          </section>
        )
      })}

      <BuyerPhotos reviews={reviews} />

      <form id="order" onSubmit={submit} noValidate className={`${card} scroll-mt-4 space-y-4`}>
        <h2 className={heading}>{w.form}</h2>
        {offers.length > 0 && (
          <fieldset className="space-y-2">
            <legend className="mb-2 font-bold">{w.offer}</legend>
            {offers.map((o, i) => (
              <label key={i} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 p-3 ${i === offer ? "border-[var(--c-pink,#C4336A)] bg-[var(--c-pink-soft,#FFF0F3)]" : "border-[var(--c-line,#D4ECFD)]"}`}>
                <input type="radio" name="offer" checked={i === offer} onChange={() => setOffer(i)} />
                <span className="flex-1 font-bold">{o.label || `${o.qty}${w.piece}`}{o.freeDelivery && <span className="block text-sm text-[var(--c-pink,#C4336A)]">{w.delivery}: {w.free}</span>}</span>
                <span className="text-lg font-extrabold">{money(o.price)}</span>
              </label>
            ))}
          </fieldset>
        )}
        {product.variants.length > 1 && variants.map((v, i) => (
          <label key={i} className="block text-sm font-bold">{w.choose}{qty > 1 ? ` ${i + 1}` : ""}
            <select className={input} value={v} onChange={(e) => setPicked(variants.map((x, n) => (n === i ? e.target.value : x)))}>
              {product.variants.map((o) => <option key={o.id} value={o.id} disabled={o.stock < 1}>{o.label || product.name}{o.stock < 1 ? ` (${w.out})` : ""}</option>)}
            </select>
          </label>
        ))}
        <input className={input} aria-label={w.name} placeholder={w.name} autoComplete="name" value={form.name} onChange={(e) => set({ name: e.target.value })} />
        <input className={input} aria-label={w.phone} placeholder={w.phone} inputMode="numeric" autoComplete="tel-national" value={form.phone}
          onChange={(e) => { let v = digits(e.target.value).replace(/^88(?=0)/, ""); if (v.startsWith("1")) v = "0" + v; set({ phone: v.slice(0, 11) }) }} />
        <select className={input} aria-label={w.district} value={form.district} onChange={(e) => set({ district: e.target.value })}>
          <option value="">{w.district}</option>
          {ALL_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <textarea className={`${input} py-3`} rows={2} aria-label={w.address} placeholder={w.address} autoComplete="street-address" value={form.address} onChange={(e) => set({ address: e.target.value })} />

        {bumpOk && (
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[var(--c-pink,#C4336A)] p-3">
            <input type="checkbox" checked={addBump} onChange={(e) => setAddBump(e.target.checked)} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {bump!.images[0] && <img src={bump!.images[0]} alt="" className="h-14 w-14 rounded-lg object-cover" />}
            <span className="flex-1 font-bold">{page.bumpText || `${w.add}: ${bump!.name}`}</span>
            <span className="font-extrabold">+{money(Number(page.bumpPrice))}</span>
          </label>
        )}

        <dl className="space-y-1 border-t border-[var(--c-line,#D4ECFD)] pt-3 text-[#24303E]">
          <div className="flex justify-between"><dt>{w.price}</dt><dd>{money(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>{w.delivery}</dt><dd>{free ? w.free : delivery === null ? "–" : money(delivery)}</dd></div>
          <div className="flex justify-between text-lg font-extrabold"><dt>{w.total}</dt><dd>{money(total)}</dd></div>
        </dl>

        {advance > 0 ? (
          <div className="space-y-2 rounded-xl bg-[var(--c-soft,#E3F3FE)] p-3">
            <p className="font-bold">{w.advance} {money(advance)}{bkash && ` · bKash: ${bkash}`}{nagad && ` · Nagad: ${nagad}`}</p>
            <select className={input} aria-label="Payment" value={form.method} onChange={(e) => set({ method: e.target.value })}><option value="BKASH">bKash</option><option value="NAGAD">Nagad</option></select>
            <input className={input} aria-label={w.trx} placeholder={w.trx} value={form.trx} onChange={(e) => set({ trx: e.target.value })} />
          </div>
        ) : <p className="text-center text-sm font-bold">{w.cod}</p>}

        {error && <p role="alert" className="text-center font-bold text-[#C4336A]">{error}</p>}
        <button type="submit" disabled={busy || !firstInStock} className={`${button} w-full`}>{!firstInStock ? w.out : busy ? "…" : `${w.confirm} · ${money(total)}`}</button>
      </form>

      <div className={`fixed inset-x-0 z-50 flex justify-center gap-2 border-t border-[var(--c-line,#D4ECFD)] bg-white p-3 ${page.menu === "Show" ? "bottom-16 md:bottom-0" : "bottom-0"}`}>
        {page.phone && <a href={`tel:${digits(page.phone)}`} className="inline-flex min-h-12 items-center whitespace-nowrap rounded-full border border-[var(--c-line,#D4ECFD)] px-4 font-bold">{w.call}</a>}
        {page.whatsapp && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(product.name)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center whitespace-nowrap rounded-full border border-[var(--c-line,#D4ECFD)] px-4 font-bold">WhatsApp</a>}
        <a href="#order" className={`${button} flex-1 whitespace-nowrap !px-4 md:flex-none`}>{page.button || w.order}</a>
      </div>
    </div>
  )
}
