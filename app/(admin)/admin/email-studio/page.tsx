"use client"

import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/admin/ui/Button"

export default function EmailStudioPage() {
  const [key, setKey] = useState("order_confirmation")
  const [data, setData] = useState<any>(null)
  const [to, setTo] = useState("")
  const [mobile, setMobile] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch(`/api/admin/settings/email-preview?key=${key}`)
      .then((r) => r.json())
      .then((d) => (d.error ? toast.error(d.error) : setData(d)))
      .catch(() => toast.error("Could not load the preview"))
  }, [key])

  const test = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const res = await fetch("/api/admin/settings/email-preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ templateKey: key, recipientEmail: to }) })
    const out = await res.json().catch(() => ({}))
    setBusy(false)
    res.ok ? toast.success(out.message) : toast.error(out.error || "Could not send")
  }

  return (
    <div>
      <PageHeader title="Email Studio" description="See each email your customers get, with sample data, and send yourself a test." />
      <form className="flex flex-wrap items-center gap-2 text-sm" onSubmit={test}>
        <select className="h-10 max-w-full rounded-xl border border-input bg-card px-2" aria-label="Email" value={key} onChange={(e) => setKey(e.target.value)}>
          {(data?.templates || []).map((t: any) => <option key={t.key} value={t.key}>{t.category}: {t.label}</option>)}
        </select>
        <Button variant="secondary" onClick={() => setMobile(!mobile)}>{mobile ? "Desktop width" : "Phone width"}</Button>
        <input type="email" required className="h-10 rounded-xl border border-input bg-card px-3" placeholder="you@example.com" aria-label="Send test to" value={to} onChange={(e) => setTo(e.target.value)} />
        <Button type="submit" loading={busy}>Send test</Button>
      </form>
      {!data && <div aria-busy="true" aria-label="Loading preview" className="h-64 animate-pulse rounded-2xl bg-muted" />}
      {data && (
        <>
          <p className="text-sm"><span className="text-muted-foreground">Subject:</span> {data.subject}</p>
          <iframe title="Email preview" sandbox="" srcDoc={data.html} className="h-[75vh] rounded-2xl border border-border bg-card" style={{ width: mobile ? 390 : "100%" }} />
        </>
      )}
    </div>
  )
}
