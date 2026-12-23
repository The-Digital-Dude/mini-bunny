"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { PLACEHOLDERS, SMS_STATUSES, type Messages } from "@/lib/messageDefaults"

const box = "rounded-2xl border border-slate-200 bg-white p-4 text-sm space-y-2"
const input = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"

export default function MessagesPage() {
  const [data, setData] = useState<(Messages & { smsReady: boolean }) | null>(null)
  useEffect(() => {
    fetch("/api/admin/message-templates").then((r) => r.json()).then(setData).catch(() => toast.error("Could not load"))
  }, [])
  if (!data?.whatsapp) return <p className="text-sm text-slate-500">Loading…</p>

  const save = async () => {
    const res = await fetch("/api/admin/message-templates", { method: "PUT", body: JSON.stringify(data) })
    res.ok ? toast.success("Saved") : toast.error("Could not save")
  }
  const wa = (i: number, patch: object) => setData({ ...data, whatsapp: data.whatsapp.map((t, n) => (n === i ? { ...t, ...patch } : t)) })
  const sms = (s: string, patch: object) => setData({ ...data, sms: { ...data.sms, [s]: { ...data.sms[s], ...patch } } })

  return (
    <div className="space-y-4 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">WhatsApp and SMS messages</h1>
        <p className="text-sm text-slate-500">These words are replaced for each order: {PLACEHOLDERS}</p>
      </div>
      <div className={box}>
        <p className="font-bold">WhatsApp messages (you send them with one click)</p>
        {data.whatsapp.map((t, i) => (
          <div key={t.id} className="space-y-1 border-t border-slate-100 pt-2">
            <div className="flex gap-2">
              <input className={input} aria-label="Button name" placeholder="Button name" value={t.name} onChange={(e) => wa(i, { name: e.target.value })} />
              <button type="button" className="text-xs underline text-rose-700" onClick={() => setData({ ...data, whatsapp: data.whatsapp.filter((_, n) => n !== i) })}>Remove</button>
            </div>
            <textarea className={`${input} h-24`} aria-label={`${t.name} message`} value={t.text} onChange={(e) => wa(i, { text: e.target.value })} />
          </div>
        ))}
        <button type="button" className="text-xs font-semibold underline" onClick={() => setData({ ...data, whatsapp: [...data.whatsapp, { id: String(Date.now()), name: "", text: "" }] })}>Add a message</button>
      </div>
      <div className={box}>
        <p className="font-bold">Automatic SMS</p>
        {!data.smsReady && <p className="text-amber-700">No SMS is sent until you add a gateway key and sender ID in <Link className="underline" href="/admin/settings">Settings</Link>.</p>}
        {SMS_STATUSES.map((s) => (
          <div key={s} className="space-y-1 border-t border-slate-100 pt-2">
            <label className="flex items-center gap-2 font-semibold">
              <input type="checkbox" checked={data.sms[s].on} onChange={(e) => sms(s, { on: e.target.checked })} />
              When {s.toLowerCase()}
            </label>
            <textarea className={`${input} h-16`} aria-label={`SMS when ${s.toLowerCase()}`} value={data.sms[s].text} onChange={(e) => sms(s, { text: e.target.value })} />
            <p className="text-xs text-slate-500">{data.sms[s].text.length} characters. Bangla SMS is billed per 70.</p>
          </div>
        ))}
      </div>
      <button className="h-10 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white" onClick={save}>Save messages</button>
    </div>
  )
}
