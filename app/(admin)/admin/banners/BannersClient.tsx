"use client"

import { uploadImage } from "@/lib/uploadImage"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { controlClass } from "@/components/admin/ui/Field"
import { useState } from "react"
import { toast } from "sonner"
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { HeroSlide } from "@/lib/heroSlides"

export default function BannersClient({ initial }: { initial: HeroSlide[] }) {
  const [slides, setSlides] = useState(initial)
  const [busy, setBusy] = useState(false)

  const update = (i: number, patch: Partial<HeroSlide>) => setSlides((l) => l.map((s, j) => (j === i ? { ...s, ...patch } : s)))
  const move = (i: number, d: number) =>
    setSlides((l) => {
      const n = [...l]
      if (!n[i + d]) return l
      ;[n[i], n[i + d]] = [n[i + d], n[i]]
      return n
    })

  const upload = (file: File) =>
    uploadImage(file, "banner-images").catch((e) => { toast.error(e.message); return null })

  async function addSlides(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    for (const file of Array.from(files)) {
      const url = await upload(file)
      if (url) setSlides((l) => [...l, { image: url, focus: "center", link: "/shop", title: "Premium Baby Products", buttonText: "Shop Now", active: true }])
    }
    setBusy(false)
  }

  async function save() {
    setBusy(true)
    try {
      const res = await fetch("/api/admin/banners", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slides }) })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || "Could not save")
      toast.success("Banners saved")
    } catch (e: any) {
      toast.error(e.message || "Could not save")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="rounded-xl border border-info-line bg-info-soft p-3 text-sm text-info">
        Banners can also be changed in the <a href="/admin/home-builder" className="font-semibold underline">Homepage builder</a>, with a preview. Once you publish there, the builder&apos;s banners are the ones shown.
      </p>
      {slides.length === 0 && <p className="rounded-2xl border border-border bg-card shadow-bunny-soft p-6 text-sm text-muted-foreground">No banners yet. The homepage shows its standard hero until you add one.</p>}
      {slides.map((s, i) => (
        <div key={s.image} className="grid gap-4 rounded-2xl border border-border bg-card shadow-bunny-soft p-4 md:grid-cols-[240px_1fr]">
          <div className="space-y-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt="" className="aspect-video w-full rounded-lg object-cover" />
            <label className="block text-xs font-medium">
              Phone image (optional)
              <input
                type="file"
                accept="image/*"
                className="mt-1 block w-full text-xs"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  setBusy(true)
                  const url = await upload(f)
                  if (url) update(i, { mobileImage: url })
                  setBusy(false)
                }}
              />
            </label>
            {s.mobileImage && <button type="button" className="text-xs underline" onClick={() => update(i, { mobileImage: undefined })}>Remove phone image</button>}
          </div>
          <div className="grid content-start gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium">Headline on phones<Input value={s.title} onChange={(e) => update(i, { title: e.target.value })} /></label>
            <label className="text-xs font-medium">Button text on phones<Input value={s.buttonText} onChange={(e) => update(i, { buttonText: e.target.value })} /></label>
            <label className="text-xs font-medium">Opens this page<Input value={s.link} placeholder="/shop?category=toys" onChange={(e) => update(i, { link: e.target.value })} /></label>
            <label className="text-xs font-medium">
              Keep which side on phones
              <select className={`mt-1 ${controlClass}`} value={s.focus} onChange={(e) => update(i, { focus: e.target.value as HeroSlide["focus"] })}>
                <option value="left">Left</option>
                <option value="center">Middle</option>
                <option value="right">Right</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.active} onChange={(e) => update(i, { active: e.target.checked })} /> Show on site</label>
            <div className="flex justify-end gap-1">
              <Button type="button" variant="outline" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
              <Button type="button" variant="outline" size="icon" aria-label="Move down" disabled={i === slides.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
              <Button type="button" variant="outline" size="icon" aria-label="Remove slide" onClick={async () => {
                if (await confirmDialog({ title: "Remove this slide?", description: "It disappears from the homepage when you save.", confirmLabel: "Remove", tone: "danger" })) setSlides((l) => l.filter((x) => x.image !== s.image))
              }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium">Add banners <input type="file" accept="image/*" multiple disabled={busy} className="ml-2 text-xs" onChange={(e) => { addSlides(e.target.files); e.target.value = "" }} /></label>
        <Button type="button" onClick={save} disabled={busy}>{busy ? "Working…" : "Save banners"}</Button>
      </div>
    </div>
  )
}
