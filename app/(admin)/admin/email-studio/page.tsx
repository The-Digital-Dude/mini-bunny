"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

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
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Email Studio</h1>
        <p className="text-sm text-slate-500">See each email your customers get, with sample data, and send yourself a test.</p>
      </div>
      <form className="flex flex-wrap items-center gap-2 text-sm" onSubmit={test}>
        <select className="h-9 rounded-lg border border-slate-200 px-2" aria-label="Email" value={key} onChange={(e) => setKey(e.target.value)}>
          {(data?.templates || []).map((t: any) => <option key={t.key} value={t.key}>{t.category}: {t.label}</option>)}
        </select>
        <button type="button" className="h-9 rounded-xl border border-slate-200 px-3 text-xs font-semibold" onClick={() => setMobile(!mobile)}>{mobile ? "Desktop width" : "Phone width"}</button>
        <input type="email" required className="h-9 rounded-lg border border-slate-200 px-3" placeholder="you@example.com" aria-label="Send test to" value={to} onChange={(e) => setTo(e.target.value)} />
        <button disabled={busy} className="h-9 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white disabled:opacity-40">Send test</button>
      </form>
      {data && (
        <>
          <p className="text-sm"><span className="text-slate-500">Subject:</span> {data.subject}</p>
          <iframe title="Email preview" sandbox="" srcDoc={data.html} className="h-[75vh] rounded-2xl border border-slate-200 bg-white" style={{ width: mobile ? 390 : "100%" }} />
        </>
      )}
    </div>
  )
}
