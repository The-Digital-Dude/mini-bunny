"use client"

import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { statusLabel } from "@/components/admin/ui/StatusBadge"
import { controlClass } from "@/components/admin/ui/Field"
import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Button } from "@/components/admin/ui/Button"
import { PLACEHOLDERS, SMS_STATUSES, type Messages } from "@/lib/messageDefaults"

const box = "shadow-bunny-soft rounded-2xl border border-border bg-card p-4 text-sm space-y-2"
const input = controlClass

export default function MessagesPage() {
  const [data, setData] = useState<(Messages & { smsReady: boolean }) | null>(null)
  useEffect(() => {
    fetch("/api/admin/message-templates").then((r) => r.json()).then(setData).catch(() => toast.error("Could not load"))
  }, [])
  if (!data?.whatsapp) return <div aria-busy="true" aria-label="Loading" className="h-64 animate-pulse rounded-2xl bg-muted" />

  const save = async () => {
    await apiAction("/api/admin/message-templates", { method: "PUT", body: data, success: "Messages saved", error: "Could not save" })
  }
  const wa = (i: number, patch: object) => setData({ ...data, whatsapp: data.whatsapp.map((t, n) => (n === i ? { ...t, ...patch } : t)) })
  const sms = (s: string, patch: object) => setData({ ...data, sms: { ...data.sms, [s]: { ...data.sms[s], ...patch } } })

  return (
    <div className="space-y-4 max-w-2xl">
      <PageHeader title="WhatsApp & SMS" description={`Message wording. These words are replaced for each order: ${PLACEHOLDERS}`} />
      <div className={box}>
        <p className="font-bold">WhatsApp messages (you send them with one click)</p>
        {data.whatsapp.map((t, i) => (
          <div key={t.id} className="space-y-1 border-t border-border pt-2">
            <div className="flex gap-2">
              <input className={input} aria-label="Button name" placeholder="Button name" value={t.name} onChange={(e) => wa(i, { name: e.target.value })} />
              <Button variant="ghost" size="sm" className="text-danger" onClick={async () => {
                if (await confirmDialog({ title: `Remove the message "${t.name}"?`, description: "It is removed when you save.", confirmLabel: "Remove", tone: "danger" })) setData({ ...data, whatsapp: data.whatsapp.filter((_, n) => n !== i) })
              }}>Remove</Button>
            </div>
            <textarea className={`${input} h-24`} aria-label={`${t.name} message`} value={t.text} onChange={(e) => wa(i, { text: e.target.value })} />
          </div>
        ))}
        <Button variant="secondary" size="sm" onClick={() => setData({ ...data, whatsapp: [...data.whatsapp, { id: String(Date.now()), name: "", text: "" }] })}>Add a message</Button>
      </div>
      <div className={box}>
        <p className="font-bold">Automatic SMS</p>
        {!data.smsReady && <p className="text-warning">No SMS is sent until you add a gateway key and sender ID in <Link className="underline" href="/admin/settings">Settings</Link>.</p>}
        {SMS_STATUSES.map((s) => (
          <div key={s} className="space-y-1 border-t border-border pt-2">
            <label className="flex items-center gap-2 font-semibold">
              <input type="checkbox" checked={data.sms[s].on} onChange={(e) => sms(s, { on: e.target.checked })} />
              When {statusLabel(s).toLowerCase()}
            </label>
            <textarea className={`${input} h-16`} aria-label={`SMS when ${statusLabel(s).toLowerCase()}`} value={data.sms[s].text} onChange={(e) => sms(s, { text: e.target.value })} />
            <p className="text-xs text-muted-foreground">{data.sms[s].text.length} characters. Bangla SMS is billed per 70.</p>
          </div>
        ))}
      </div>
      <Button onClick={save}>Save messages</Button>
    </div>
  )
}
