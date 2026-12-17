"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export default function RulesClient({ zones, rates, schedules }: { zones: any[]; rates: any[]; schedules: any[] }) {
  const router = useRouter()
  const [rate, setRate] = useState({ zoneId: zones[0]?.id ?? "", label: "", minQty: "", maxQty: "", minWeight: "", maxWeight: "", rate: "" })
  const [sched, setSched] = useState({ district: "", leadDays: "2", cutoffHour: "14", workingDays: [0, 1, 2, 3, 4, 6], blackout: "" })

  async function call(url: string, method: string, body?: unknown) {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
    if (!res.ok) return toast.error("Could not save")
    toast.success("Saved")
    router.refresh()
  }

  const field = (key: keyof typeof rate, label: string, type = "number") => (
    <label className="text-xs space-y-1">{label}<Input type={type} value={rate[key]} onChange={(e) => setRate({ ...rate, [key]: e.target.value })} /></label>
  )

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Delivery rules</h1>
        <p className="text-sm text-muted-foreground">Rates by item count or weight, and the dates customers can choose at checkout.</p>
      </div>

      <section className="border rounded-xl p-4 space-y-3">
        <h2 className="font-semibold">Rates by quantity or weight (grams)</h2>
        {!zones.length && <p className="text-sm">Add a shipping zone first.</p>}
        {rates.map((r) => (
          <div key={r.id} className="flex justify-between gap-3 text-sm">
            <span>{zones.find((z) => z.id === r.zoneId)?.name} — {r.label}: ৳{Number(r.rate)}</span>
            <button className="text-red-600" onClick={() => call(`/api/admin/shipping-rates?id=${r.id}`, "DELETE")}>Delete</button>
          </div>
        ))}
        <form className="grid grid-cols-2 md:grid-cols-4 gap-3" onSubmit={(e) => { e.preventDefault(); call("/api/admin/shipping-rates", "POST", rate) }}>
          <label className="text-xs space-y-1">Zone
            <select className="w-full border rounded-md h-10 px-2 bg-white text-sm" value={rate.zoneId} onChange={(e) => setRate({ ...rate, zoneId: e.target.value })}>
              {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
          </label>
          {field("label", "Name", "text")}
          {field("minQty", "Min items")}
          {field("maxQty", "Max items")}
          {field("minWeight", "Min grams")}
          {field("maxWeight", "Max grams")}
          {field("rate", "Charge ৳")}
          <Button type="submit" className="self-end" disabled={!rate.zoneId || !rate.label || !rate.rate}>Add rate</Button>
        </form>
      </section>

      <section className="border rounded-xl p-4 space-y-3">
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
          <label className="text-xs space-y-1">District (blank = all)<Input value={sched.district} onChange={(e) => setSched({ ...sched, district: e.target.value })} /></label>
          <label className="text-xs space-y-1">Days needed<Input type="number" value={sched.leadDays} onChange={(e) => setSched({ ...sched, leadDays: e.target.value })} /></label>
          <label className="text-xs space-y-1">Cut-off hour (0–23)<Input type="number" value={sched.cutoffHour} onChange={(e) => setSched({ ...sched, cutoffHour: e.target.value })} /></label>
          <label className="text-xs space-y-1 col-span-2 md:col-span-3">Closed dates (2027-01-01, ...)<Input value={sched.blackout} onChange={(e) => setSched({ ...sched, blackout: e.target.value })} /></label>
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
    </div>
  )
}
