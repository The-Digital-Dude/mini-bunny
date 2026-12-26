"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Check, MessageCircle, Phone } from "lucide-react"

const round = "inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:border-primary disabled:opacity-50"

/** Call and WhatsApp for one buyer. `href` is a ready-made message; otherwise the server writes it. */
export default function SendWhatsApp({ kind, phone, name, link, href, done, label = "WhatsApp" }: { label?: string; kind: string; phone: string; name: string; link?: string; href?: string; done?: boolean }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const post = (action: string) => fetch("/api/admin/follow-ups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, kind, phone, name, link }) }).catch(() => null)

  async function send() {
    // opened before the request, so the browser does not block it as a pop-up
    const chat = window.open("about:blank", "_blank")
    setBusy(true)
    const res = await post("message")
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) {
      chat?.close()
      return toast.error(data?.error || "Could not prepare the message")
    }
    if (chat) chat.location.href = href || data.url
    router.refresh()
  }

  return (
    <div className="flex flex-wrap gap-2">
      <a href={`tel:${phone}`} className={round} aria-label={`Call ${name}`}><Phone className="h-4 w-4" />Call</a>
      <button type="button" className={round} disabled={busy} onClick={send}><MessageCircle className="h-4 w-4" />{label}</button>
      {done && <button type="button" className={round} disabled={busy} onClick={async () => { setBusy(true); if (!(await post("done"))?.ok) toast.error("Could not save"); setBusy(false); router.refresh() }}><Check className="h-4 w-4" />Done</button>}
    </div>
  )
}
