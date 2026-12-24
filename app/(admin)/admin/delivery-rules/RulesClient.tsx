"use client"

import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { Field, controlClass } from "@/components/admin/ui/Field"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { useState } from "react"
import { Sections } from "@/components/admin/ui/Sections"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export default function RulesClient({ zones, rates, schedules }: { zones: any[]; rates: any[]; schedules: any[] }) {
  const router = useRouter()
  const [rate, setRate] = useState({ zoneId: zones[0]?.id ?? "", label: "", minQty: "", maxQty: "", minWeight: "", maxWeight: "", rate: "" })
  const [sched, setSched] = useState({ district: "", leadDays: "2", cutoffHour: "14", workingDays: [0, 1, 2, 3, 4, 6], blackout: "" })

  async function call(url: string, method: "POST" | "PUT" | "DELETE", body?: unknown) {
    const res = await apiAction(url, { method, body, success: method === "DELETE" ? "Rate deleted" : "Saved", error: "Could not save" })
    if (res.ok) router.refresh()
  }

  async function removeRate(id: string, label: string) {
    if (!(await confirmDialog({ title: `Delete the rate ${label}?`, description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    call(`/api/admin/shipping-rates?id=${id}`, "DELETE")
  }

  const field = (key: keyof typeof rate, label: string, type = "number") => (
    <Field label={label}><input className={controlClass} type={type} value={rate[key]} onChange={(e) => setRate({ ...rate, [key]: e.target.value })} /></Field>
  )

  return (
    <div className="space-y-4">
      <PageHeader title="Delivery rules" description="Charges by item count or weight, and the dates customers can choose at checkout." />

      <Sections sections={[
        { id: "rates", label: "Extra rates", content: (
      <section className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-bunny-soft">
        <h2 className="font-semibold">Rates by quantity or weight (grams)</h2>
        {!zones.length && <p className="text-sm">Add a delivery zone first.</p>}
        {rates.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-3 text-sm">
            <span>{zones.find((z) => z.id === r.zoneId)?.name} — {r.label}: ৳{Number(r.rate)}</span>
            <Button type="button" variant="ghost" size="sm" className="text-danger" onClick={() => removeRate(r.id, r.label)}>Delete</Button>
          </div>
        ))}
        {!!zones.length && !rates.length && <p className="text-sm text-muted-foreground">No extra rates yet. The zone charge applies.</p>}
        <form className="grid grid-cols-2 md:grid-cols-4 gap-3" onSubmit={(e) => { e.preventDefault(); call("/api/admin/shipping-rates", "POST", rate) }}>
          <Field label="Zone">
            <select className={controlClass} value={rate.zoneId} onChange={(e) => setRate({ ...rate, zoneId: e.target.value })}>
              {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
          </Field>
          {field("label", "Name", "text")}
          {field("minQty", "Min items")}
          {field("maxQty", "Max items")}
          {field("minWeight", "Min grams")}
          {field("maxWeight", "Max grams")}
          {field("rate", "Charge ৳")}
          <Button type="submit" className="self-end" disabled={!rate.zoneId || !rate.label || !rate.rate}>Add rate</Button>
        </form>
      </section>
        ) },
        { id: "dates", label: "Delivery dates", content: (
      <section className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-bunny-soft">
        <h2 className="font-semibold">Delivery dates</h2>
        {schedules.map((s) => (
          <p key={s.id} className="text-sm">{s.district || "All districts"}: {s.leadDays} days ahead, after {s.cutoffHour}:00 add one day</p>
        ))}
        <form
          className="grid grid-cols-2 md:grid-cols-3 gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            call("/api/admin/delivery-schedule", "PUT", { ...sched, blackoutDates: sched.blackout.split(",").map((d) => d.trim()).filter(Boolean) })
          }}
        >
          <Field label="District (blank = all)"><Input value={sched.district} onChange={(e) => setSched({ ...sched, district: e.target.value })} /></Field>
          <Field label="Days needed"><Input type="number" value={sched.leadDays} onChange={(e) => setSched({ ...sched, leadDays: e.target.value })} /></Field>
          <Field label="Cut-off hour (0–23)"><Input type="number" value={sched.cutoffHour} onChange={(e) => setSched({ ...sched, cutoffHour: e.target.value })} /></Field>
          <Field label="Closed dates, like 2027-01-01, separated by commas" className="col-span-2 md:col-span-3"><Input value={sched.blackout} onChange={(e) => setSched({ ...sched, blackout: e.target.value })} /></Field>
          <div className="col-span-2 md:col-span-3 flex flex-wrap gap-3 text-sm">
            {DAYS.map((d, i) => (
              <label key={d} className="flex items-center gap-1">
                <input type="checkbox" checked={sched.workingDays.includes(i)} onChange={(e) => setSched({ ...sched, workingDays: e.target.checked ? [...sched.workingDays, i] : sched.workingDays.filter((x) => x !== i) })} />
                {d}
              </label>
            ))}
          </div>
          <Button type="submit">Save dates</Button>
        </form>
      </section>
        ) },
      ]} />
    </div>
  )
}
