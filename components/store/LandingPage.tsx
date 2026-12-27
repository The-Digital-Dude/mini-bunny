"use client"

import { useEffect, useRef, useState } from "react"
import { advanceFor, FONTS, offersOf, WORDS, type Landing } from "@/lib/landing"
import type { LandingProduct } from "@/lib/landingServer"
import type { PhotoReview } from "@/lib/photoReviews"
import { ALL_DISTRICTS } from "@/lib/bangladeshAddress"
import { trackInitiateCheckout, trackPurchase, trackViewContent } from "@/lib/analytics"
import BuyerPhotos from "@/components/store/BuyerPhotos"
import { Block, button, card, heading, money, type Ctx } from "@/components/store/landing/Sections"

export type LandingData = {
  slug: string
  page: Landing
  product: LandingProduct
  bump: LandingProduct | null
  extras: LandingProduct[]
  upsell: LandingProduct | null
  bkash: string
  nagad: string
  reviews?: PhotoReview[]
  recent?: { district: string; at: string }[]
  fonts?: Record<string, string>
}
type Props = LandingData & { preview: boolean; editing?: boolean; selected?: string; onSelect?: (id: string) => void }

const input = "w-full min-h-12 rounded-xl border border-[var(--c-line,#D4ECFD)] bg-white px-4 text-base text-[#24303E]"
const digits = (s: string) => s.replace(/\D/g, "")
const inStock = (p: LandingProduct) => p.variants.find((v) => v.stock > 0)

export default function LandingPage({ slug, page, product, bump, extras, upsell, bkash, nagad, reviews = [], recent = [], fonts = {}, preview, editing, selected, onSelect }: Props) {
  const w = WORDS[page.lang === "English" ? "English" : "Bangla"]
  const offers = offersOf(page)
  const first = inStock(product)
  const best = Math.max(0, offers.findIndex((o) => o.best))
  const [chosen, setOffer] = useState<number | null>(null)
  const offer = Math.min(chosen ?? best, Math.max(0, offers.length - 1))
  const [picked, setPicked] = useState<string[]>([])
  const [ticked, setTicked] = useState<Record<string, string>>({}) // extra product → variant
  const [form, setForm] = useState({ name: "", phone: "", district: "", address: "", note: "", time: "", trx: "", method: "BKASH" })
  const [addBump, setAddBump] = useState(false)
  const [code, setCode] = useState("")
  const [coupon, setCoupon] = useState<{ code: string; off: number; freeShip: boolean } | null>(null)
  const [exit, setExit] = useState<"" | "offered" | "taken" | "gone">("")
  const [shipping, setShipping] = useState<number | null>(null)
  const [guardAdvance, setGuardAdvance] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState<{ orderId: string; orderNumber: string; total: number } | null>(null)
  const [upsold, setUpsold] = useState<"" | "busy" | "added" | "no">("")
  const session = useRef("")
  const started = useRef(false)

  const qty = offers[offer]?.qty ?? 1
  const variants = Array.from({ length: qty }, (_, i) => (product.variants.some((v) => v.id === picked[i]) ? picked[i] : first?.id || product.variants[0].id))
  const firstPick = product.variants.find((v) => v.id === variants[0])!
  const bumpOk = !!bump && Number(page.bumpPrice) > 0 && !!inStock(bump)
  const mainTotal = offers[offer]?.price ?? firstPick.price
  const extraRows = extras.map((p) => ({ p, price: Number(page.extras.find((x) => x?.productId === p.id)?.price) || p.variants[0].price }))
  const subtotal = mainTotal + (addBump && bumpOk ? Number(page.bumpPrice) : 0) + extraRows.reduce((s, r) => s + (ticked[r.p.id] ? r.price : 0), 0)
  const discount = Math.min(subtotal, (coupon?.off ?? 0) + (exit === "taken" && page.exit === "Money off" ? Number(page.exitAmount) || 0 : 0))
  const freeOver = Number(page.freeOver) || 0
  const free = !!offers[offer]?.freeDelivery || (freeOver > 0 && subtotal >= freeOver) || !!coupon?.freeShip || (exit === "taken" && page.exit === "Free delivery")
  const delivery = free ? 0 : shipping
  const total = subtotal - discount + (delivery ?? 0)
  const usual = form.district || page.advance === "Fixed amount" ? advanceFor(page.advance, page.advanceAmount, delivery ?? 0, total) : 0
  const advance = Math.max(usual, guardAdvance)
  const stock = product.variants.reduce((n, v) => n + Math.max(0, v.stock), 0)
  const times = page.times.split("\n").map((x) => x.trim()).filter(Boolean)

  const send = (body: object) => fetch("/api/store/landing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, sessionId: session.current, ...body }) })
  const basket = () => ({ offer, variants, bump: addBump, extras: Object.entries(ticked).filter(([, v]) => v).map(([productId, variantId]) => ({ productId, variantId })), coupon: coupon?.code ?? "", exit: exit === "taken" })

  useEffect(() => {
    if (editing) return
    const key = `lp_${slug}`
    const seen = sessionStorage.getItem(key)
    session.current = seen || Math.random().toString(36).slice(2) + Date.now().toString(36)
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
    if (preview || editing || done || !/^01[3-9]\d{8}$/.test(form.phone)) return
    const timer = setTimeout(() => send({ action: "lead", phone: form.phone, name: form.name, ...basket() }).catch(() => {}), 1500)
    return () => clearTimeout(timer)
  }, [form.phone, form.name, offer, addBump, picked, ticked]) // eslint-disable-line react-hooks/exhaustive-deps

  // one offer for someone about to leave: mouse out of the top, or a long pause on a phone
  useEffect(() => {
    if (editing || done || page.exit === "Off" || !page.exit || exit) return
    if (sessionStorage.getItem(`lp_exit_${slug}`)) return
    const offerIt = () => { sessionStorage.setItem(`lp_exit_${slug}`, "1"); setExit("offered") }
    const out = (e: MouseEvent) => { if (e.clientY <= 0) offerIt() }
    let idle = setTimeout(offerIt, 45_000)
    const touch = () => { clearTimeout(idle); idle = setTimeout(offerIt, 45_000) }
    document.addEventListener("mouseout", out)
    for (const e of ["scroll", "keydown", "pointerdown"]) window.addEventListener(e, touch, { passive: true })
    return () => { clearTimeout(idle); document.removeEventListener("mouseout", out); for (const e of ["scroll", "keydown", "pointerdown"]) window.removeEventListener(e, touch) }
  }, [exit, done, page.exit, editing, slug])

  // recent real orders, one at a time
  const [pop, setPop] = useState(-1)
  useEffect(() => {
    if (editing || page.popups !== "On" || !recent.length) return
    let i = 0, hide: ReturnType<typeof setTimeout>
    const show = () => { setPop(i++ % recent.length); hide = setTimeout(() => setPop(-1), 6000) }
    const start = setTimeout(show, 8000)
    const every = setInterval(show, 25_000)
    return () => { clearTimeout(start); clearTimeout(hide); clearInterval(every) }
  }, [page.popups, recent.length, editing])
  const ago = (at: string) => { const h = Math.max(1, Math.round((Date.now() - new Date(at).getTime()) / 3_600_000)); return h < 24 ? `${h} ${w.hours}` : `${Math.round(h / 24)} ${w.days}` }

  const set = (part: Partial<typeof form>) => {
    if (!started.current && !preview) {
      started.current = true
      trackInitiateCheckout(total, [{ productId: product.id, quantity: qty }])
    }
    setError("")
    if (part.phone !== undefined) setGuardAdvance(0)
    setForm((f) => ({ ...f, ...part }))
  }

  async function applyCoupon() {
    setError("")
    const res = await send({ action: "coupon", code, ...basket(), coupon: code }).catch(() => null)
    const data = await res?.json().catch(() => null)
    if (!res?.ok) return setError(data?.error || w.failed)
    setCoupon(data)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (preview) return setError("This page is a draft. Set it to Live to take orders.")
    if (!/^01[3-9]\d{8}$/.test(form.phone)) return setError(w.badPhone)
    if (!form.name.trim() || !form.district || form.address.trim().length < 5) return setError(w.fill)
    setBusy(true)
    const res = await send({ action: "order", ...form, ...basket() }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (data?.needAdvance) setGuardAdvance(data.needAdvance)
    if (!res?.ok) return setError((page.lang === "English" && data?.error) || w.failed + (data?.error ? ` (${data.error})` : ""))
    trackPurchase({ id: data.orderId, orderNumber: data.orderNumber, total: data.total, items: variants.map(() => ({ productId: product.id, name: product.name, price: mainTotal / qty, quantity: 1 })) })
    setDone(data)
    window.scrollTo({ top: 0 })
  }

  async function takeUpsell() {
    setUpsold("busy")
    const res = await send({ action: "upsell", orderId: done!.orderId, phone: form.phone }).catch(() => null)
    const data = await res?.json().catch(() => null)
    if (!res?.ok) { setUpsold(""); return setError(data?.error || w.failed) }
    setDone({ ...done!, total: data.total })
    setUpsold("added")
  }

  const font = fonts[FONTS[page.font]]
  const theme = {
    "--lp-r": page.corners === "Square" ? "0px" : page.corners === "Soft" ? "8px" : "16px",
    ...(page.accent ? { "--c-pink": page.accent } : {}),
    ...(page.ink ? { "--c-navy": page.ink } : {}),
    ...(font ? { "--font-heading": font, "--font-sans": font, fontFamily: font } : {}),
  } as React.CSSProperties
  const width = page.width === "Wide" ? "max-w-4xl" : "max-w-2xl"

  if (done)
    return (
      <div style={theme} className="mx-auto max-w-xl space-y-6 px-4 py-16 text-center text-[var(--c-navy,#0D4478)]">
        <h1 className="font-heading text-2xl font-extrabold">{w.thanks}</h1>
        <p className="text-lg">{w.number}: <strong>{done.orderNumber}</strong><br />{w.total}: <strong>{money(done.total)}</strong></p>
        {upsell && inStock(upsell) && Number(page.upsellPrice) > 0 && upsold !== "no" && (
          <div className={`${card} space-y-3`}>
            <p className="font-bold">{page.upsellText || `${w.upsell}: ${upsell.name}`}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {upsell.images[0] && <img src={upsell.images[0]} alt={upsell.name} className="mx-auto h-40 w-40 rounded-xl object-cover" />}
            {upsold === "added" ? <p className="font-bold text-[#1f7a4d]">{w.added}</p> : (
              <>
                <button type="button" className={`${button} w-full`} disabled={upsold === "busy"} onClick={takeUpsell}>{w.add} · +{money(Number(page.upsellPrice))}</button>
                <button type="button" className="min-h-10 text-sm underline" onClick={() => setUpsold("no")}>{w.no}</button>
              </>
            )}
            {error && <p role="alert" className="font-bold text-[#C4336A]">{error}</p>}
          </div>
        )}
      </div>
    )

  const ctx: Ctx = { title: page.title, product, price: mainTotal, stock, w, button: page.button || w.order }
  const wa = digits(page.whatsapp).replace(/^0/, "880")
  const pick = (p: LandingProduct, value: string, onChange: (v: string) => void, label: string) => (
    <select className={input} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {p.variants.map((o) => <option key={o.id} value={o.id} disabled={o.stock < 1}>{o.label || p.name}{o.stock < 1 ? ` (${w.out})` : ""}</option>)}
    </select>
  )

  return (
    <div style={{ ...theme, background: page.bg || undefined }} className="min-h-screen text-[var(--c-navy,#0D4478)]">
      <div className={`mx-auto ${width} space-y-6 px-4 pb-28 pt-4`}>
        {page.sections.map((s) => <Block key={s.id} section={s} ctx={ctx} editing={editing} selected={selected === s.id} onSelect={onSelect} />)}

        <BuyerPhotos reviews={reviews} />

        <form id="order" onSubmit={submit} noValidate className={`${card} scroll-mt-4 space-y-4`}>
          <h2 className={heading}>{page.formTitle || w.form}</h2>
          {offers.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="mb-2 font-bold">{w.offer}</legend>
              {offers.map((o, i) => (
                <label key={i} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 p-3 ${i === offer ? "border-[var(--c-pink,#C4336A)]" : "border-[var(--c-line,#D4ECFD)]"}`}>
                  <input type="radio" name="offer" checked={i === offer} onChange={() => { setOffer(i); setCoupon(null) }} />
                  <span className="flex-1 font-bold">{o.label || `${o.qty}${w.piece}`}{o.freeDelivery && <span className="block text-sm text-[var(--c-pink,#C4336A)]">{w.delivery}: {w.free}</span>}</span>
                  <span className="text-lg font-extrabold">{money(o.price)}</span>
                </label>
              ))}
            </fieldset>
          )}
          {product.variants.length > 1 && variants.map((v, i) => (
            <label key={i} className="block text-sm font-bold">{w.choose}{qty > 1 ? ` ${i + 1}` : ""}
              {pick(product, v, (x) => setPicked(variants.map((old, n) => (n === i ? x : old))), `${w.choose} ${i + 1}`)}
            </label>
          ))}

          {extraRows.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="mb-2 font-bold">{w.more}</legend>
              {extraRows.map(({ p, price }) => (
                <div key={p.id} className="space-y-2 rounded-xl border border-[var(--c-line,#D4ECFD)] p-3">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input type="checkbox" disabled={!inStock(p)} checked={!!ticked[p.id]} onChange={(e) => { setTicked({ ...ticked, [p.id]: e.target.checked ? inStock(p)!.id : "" }); setCoupon(null) }} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.images[0] && <img src={p.images[0]} alt="" className="h-14 w-14 rounded-lg object-cover" />}
                    <span className="flex-1 font-bold">{p.name}{!inStock(p) && ` (${w.out})`}</span>
                    <span className="font-extrabold">{money(price)}</span>
                  </label>
                  {ticked[p.id] && p.variants.length > 1 && pick(p, ticked[p.id], (x) => setTicked({ ...ticked, [p.id]: x }), p.name)}
                </div>
              ))}
            </fieldset>
          )}

          <input className={input} aria-label={page.nameLabel || w.name} placeholder={page.nameLabel || w.name} autoComplete="name" value={form.name} onChange={(e) => set({ name: e.target.value })} />
          <input className={input} aria-label={w.phone} placeholder={w.phone} inputMode="numeric" autoComplete="tel-national" value={form.phone}
            onChange={(e) => { let v = digits(e.target.value).replace(/^88(?=0)/, ""); if (v.startsWith("1")) v = "0" + v; set({ phone: v.slice(0, 11) }) }} />
          <select className={input} aria-label={w.district} value={form.district} onChange={(e) => set({ district: e.target.value })}>
            <option value="">{w.district}</option>
            {ALL_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <textarea className={`${input} py-3`} rows={2} aria-label={page.addressLabel || w.address} placeholder={page.addressLabel || w.address} autoComplete="street-address" value={form.address} onChange={(e) => set({ address: e.target.value })} />
          {times.length > 0 && (
            <select className={input} aria-label={w.time} value={form.time} onChange={(e) => set({ time: e.target.value })}>
              <option value="">{w.time}</option>
              {times.map((x) => <option key={x}>{x}</option>)}
            </select>
          )}
          {page.noteField === "Yes" && <input className={input} aria-label={w.note} placeholder={w.note} value={form.note} onChange={(e) => set({ note: e.target.value })} />}

          {bumpOk && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[var(--c-pink,#C4336A)] p-3">
              <input type="checkbox" checked={addBump} onChange={(e) => { setAddBump(e.target.checked); setCoupon(null) }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {bump!.images[0] && <img src={bump!.images[0]} alt="" className="h-14 w-14 rounded-lg object-cover" />}
              <span className="flex-1 font-bold">{page.bumpText || `${w.add}: ${bump!.name}`}</span>
              <span className="font-extrabold">+{money(Number(page.bumpPrice))}</span>
            </label>
          )}

          {page.coupons === "Yes" && (
            <div className="flex gap-2">
              <input className={input} aria-label={w.coupon} placeholder={w.coupon} value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setCoupon(null) }} />
              <button type="button" className="min-h-12 shrink-0 rounded-xl border border-[var(--c-line,#D4ECFD)] px-5 font-bold" disabled={!code} onClick={applyCoupon}>{w.apply}</button>
            </div>
          )}

          {freeOver > 0 && (
            <div>
              <p className="mb-1 text-center text-sm font-bold">{subtotal >= freeOver ? w.gotFree : `${money(freeOver - subtotal)} ${w.toFree}`}</p>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--c-line,#D4ECFD)]"><div className="h-full bg-[var(--c-pink,#C4336A)]" style={{ width: `${Math.min(100, (subtotal / freeOver) * 100)}%` }} /></div>
            </div>
          )}

          <dl className="space-y-1 border-t border-[var(--c-line,#D4ECFD)] pt-3">
            <div className="flex justify-between"><dt>{w.price}</dt><dd>{money(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-[#1f7a4d]"><dt>{w.discount}</dt><dd>−{money(discount)}</dd></div>}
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
          <button type="submit" disabled={busy || !first} className={`${button} w-full`}>{!first ? w.out : busy ? "…" : `${page.confirmText || w.confirm} · ${money(total)}`}</button>
        </form>
      </div>

      <div className={`fixed inset-x-0 z-40 flex justify-center gap-2 border-t border-[var(--c-line,#D4ECFD)] bg-white p-3 ${page.menu === "Show" && !editing ? "bottom-16 md:bottom-0" : "bottom-0"}`}>
        {page.phone && <a href={`tel:${digits(page.phone)}`} className="inline-flex min-h-12 items-center whitespace-nowrap rounded-full border border-[var(--c-line,#D4ECFD)] px-4 font-bold">{w.call}</a>}
        {page.whatsapp && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(product.name)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center whitespace-nowrap rounded-full border border-[var(--c-line,#D4ECFD)] px-4 font-bold">WhatsApp</a>}
        <a href="#order" className={`${button} flex-1 whitespace-nowrap !px-4 md:flex-none`}>{ctx.button}</a>
      </div>

      {pop >= 0 && recent[pop] && (
        <p role="status" className="fixed bottom-24 left-3 z-40 max-w-[80%] rounded-xl border border-[var(--c-line,#D4ECFD)] bg-white p-3 text-sm font-bold text-[#24303E] shadow-lg">
          {recent[pop].district}{page.lang === "English" ? "" : " "}{w.recent} · {ago(recent[pop].at)}
        </p>
      )}

      {exit === "offered" && (
        <div role="dialog" aria-modal="true" aria-label={page.exitText || w.claim} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className={`${card} w-full max-w-sm space-y-3 text-center`}>
            <p className="font-heading text-xl font-extrabold">{page.exitText || (page.exit === "Money off" ? `${w.discount} ${money(Number(page.exitAmount) || 0)}` : `${w.delivery}: ${w.free}`)}</p>
            <button type="button" autoFocus className={`${button} w-full`} onClick={() => { setExit("taken"); document.getElementById("order")?.scrollIntoView({ behavior: "smooth" }) }}>{w.claim}</button>
            <button type="button" className="min-h-10 text-sm underline" onClick={() => setExit("gone")}>{w.no}</button>
          </div>
        </div>
      )}
    </div>
  )
}
