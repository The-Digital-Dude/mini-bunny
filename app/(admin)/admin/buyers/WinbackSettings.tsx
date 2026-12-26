"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/admin/ui/Button"
import { controlClass, Field } from "@/components/admin/ui/Field"
import type { GroupId, Winback } from "@/lib/buyers"

export default function WinbackSettings({ settings, group, kind, label, tags }: { settings: Winback; group?: GroupId; kind?: keyof Winback; label?: string; tags?: string }) {
  const router = useRouter()
  const [value, setValue] = useState(settings)
  const [busy, setBusy] = useState(false)
  const set = (part: Partial<Winback>) => setValue({ ...value, ...part })
  const key = (kind ?? (group === "quiet" ? "winback" : group)) as keyof Winback

  async function save() {
    setBusy(true)
    const res = await fetch("/api/admin/follow-ups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "settings", settings: value }) }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return toast.error("Could not save")
    toast.success("Saved")
    router.refresh()
  }

  return (
    <details className="rounded-2xl border border-border bg-card p-4">
      <summary className="cursor-pointer font-semibold">{label ?? (group === "quiet" ? "Message and coupon" : "Message")}</summary>
      <div className="mt-3 space-y-3">
        {group === "quiet" && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Discount"><input className={controlClass} inputMode="numeric" value={value.discount} onChange={(e) => set({ discount: e.target.value })} /></Field>
            <Field label="Discount type"><select className={controlClass} value={value.type} onChange={(e) => set({ type: e.target.value })}><option value="PERCENTAGE">Percent</option><option value="FLAT">Taka</option></select></Field>
            <Field label="Code works for (days)"><input className={controlClass} inputMode="numeric" value={value.valid} onChange={(e) => set({ valid: e.target.value })} /></Field>
          </div>
        )}
        <Field label={`Message (${tags ?? (group === "quiet" ? "{name} {discount} {code} {valid}" : "{name}")})`}>
          <textarea className={`${controlClass} h-28 py-2`} value={value[key]} onChange={(e) => set({ [key]: e.target.value })} />
        </Field>
        <Button size="sm" loading={busy} onClick={save}>Save</Button>
      </div>
    </details>
  )
}
