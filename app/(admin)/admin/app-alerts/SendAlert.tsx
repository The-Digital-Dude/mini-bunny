"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"

export default function SendAlert({ count }: { count: number }) {
  const [form, setForm] = useState({ title: "", body: "", url: "/shop" })
  const [busy, setBusy] = useState(false)
  const field = "w-full rounded-xl border border-border bg-background px-3 py-2"

  async function send() {
    if (!(await confirmDialog({ title: `Send this to ${count} phone(s)?`, description: "A sent notification cannot be taken back." }))) return
    setBusy(true)
    const res = await fetch("/api/admin/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok || !data) return toast.error(data?.error || "Could not send")
    toast.success(`Sent to ${data.sent} phone(s)${data.failed ? `, ${data.failed} failed` : ""}`)
    setForm({ title: "", body: "", url: "/shop" })
  }

  return (
    <div className="max-w-xl space-y-4 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft">
      <p className="text-sm font-semibold">{count} phone(s) signed up</p>
      <label className="block space-y-1 text-sm">Title
        <input className={field} maxLength={60} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </label>
      <label className="block space-y-1 text-sm">Message
        <textarea className={field} rows={3} maxLength={160} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
      </label>
      <label className="block space-y-1 text-sm">Page it opens (for example /shop?sale=true)
        <input className={field} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
      </label>
      <Button disabled={busy || !count || !form.title.trim() || !form.body.trim()} onClick={send}>{busy ? "Sending..." : "Send"}</Button>
    </div>
  )
}
