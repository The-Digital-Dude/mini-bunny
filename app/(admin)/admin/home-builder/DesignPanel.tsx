"use client"

import { toast } from "sonner"
import ImagePicker from "@/components/admin/ImagePicker"
import { Button } from "@/components/admin/ui/Button"
import { controlClass, Field } from "@/components/admin/ui/Field"
import { BUTTONS, COLOURS, contrast, CORNERS, DEFAULT_DESIGN, FONTS, THEMES, type Design } from "@/lib/design"
import { cn } from "@/lib/utils"

const card = "space-y-3 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft"

type Props = { value: Design; onChange: (d: Design) => void; saved: Design; busy: boolean; onPublish: () => void }

export default function DesignPanel({ value, onChange, saved, busy, onPublish }: Props) {
  const changed = JSON.stringify(value) !== JSON.stringify(saved)
  const set = (part: Partial<Design>) => onChange({ ...value, ...part })
  const hard = [
    contrast(value.navy, value.bg) < 4.5 && "headings on the background",
    contrast("#FFFFFF", value.navy) < 4.5 && "the top bar",
    contrast("#FFFFFF", value.blue) < 4.5 && "white text on buttons",
    contrast("#FFFFFF", value.pink) < 4.5 && "white text on sale labels",
  ].filter(Boolean)
  const choice = (label: string, key: "headingFont" | "textFont" | "corners" | "buttons", list: readonly (readonly [string, string])[]) => (
    <Field label={label}>
      <select className={controlClass} value={value[key]} onChange={(e) => set({ [key]: e.target.value })}>
        {list.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </Field>
  )
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p aria-live="polite" className="mr-auto text-sm text-muted-foreground">{changed ? "Not published yet" : "Up to date"}</p>
        {changed && <Button size="sm" variant="secondary" disabled={busy} onClick={() => onChange(saved)}>Discard</Button>}
        <Button size="sm" loading={busy} disabled={!changed} onClick={onPublish}>Publish design</Button>
      </div>

      <div className={card}>
        <h2 className="font-heading text-base font-bold">Theme</h2>
        <div className="grid grid-cols-2 gap-2">
          {THEMES.map((t) => {
            const active = COLOURS.every(([k]) => value[k].toUpperCase() === t.colours[k])
            return (
              <button key={t.id} type="button" aria-pressed={active} onClick={() => set(t.colours)}
                className={cn("min-h-11 rounded-xl border p-2 text-left text-sm font-medium", active ? "border-primary bg-secondary" : "border-border")}>
                <span aria-hidden className="mb-1 flex gap-1">
                  {[t.colours.navy, t.colours.blue, t.colours.pink, t.colours.soft].map((c) => <span key={c} className="h-4 w-4 rounded-full border border-border" style={{ background: c }} />)}
                </span>
                {t.name}
              </button>
            )
          })}
        </div>
      </div>

      <div className={card}>
        <h2 className="font-heading text-base font-bold">Colours</h2>
        {COLOURS.map(([key, label]) => (
          <label key={key} className="flex min-h-10 items-center justify-between gap-3 text-sm font-medium">
            {label}
            <input type="color" value={value[key]} onChange={(e) => set({ [key]: e.target.value.toUpperCase() })} className="h-9 w-14 cursor-pointer rounded-lg border border-border bg-card p-1" />
          </label>
        ))}
        {hard.length > 0 && <p role="alert" className="text-sm font-medium text-danger">Hard to read: {hard.join(", ")}. Pick a darker colour.</p>}
      </div>

      <div className={card}>
        <h2 className="font-heading text-base font-bold">Fonts and shape</h2>
        {choice("Heading font", "headingFont", FONTS)}
        {choice("Text font", "textFont", FONTS)}
        {choice("Card corners", "corners", CORNERS)}
        {choice("Buttons", "buttons", BUTTONS)}
      </div>

      <div className={card}>
        <h2 className="font-heading text-base font-bold">Logo</h2>
        <p className="text-xs text-muted-foreground">Leave empty to keep the bunny. A wide picture with a clear background works best. The shop name and tagline are in Store Settings.</p>
        <p className="text-sm font-medium">Logo</p>
        <ImagePicker value={value.logo} onChange={(logo) => set({ logo })} />
        <p className="text-sm font-medium">Browser tab icon (square)</p>
        <ImagePicker value={value.favicon} onChange={(favicon) => set({ favicon })} />
      </div>

      <Button variant="ghost" size="sm" onClick={() => { onChange(DEFAULT_DESIGN); toast("Standard Mini Bunny look. Publish to apply it.") }}>Reset to the standard look</Button>
    </div>
  )
}
