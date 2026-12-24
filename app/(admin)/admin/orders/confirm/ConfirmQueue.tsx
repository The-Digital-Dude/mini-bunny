"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, MessageCircle, Phone, PhoneMissed, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { cn } from "@/lib/utils"

type Row = {
  id: string; number: string; name: string; phone: string; address: string; total: number; method: string; placed: string
  items: string[]; tries: number; lastTry: string | null; delivered: number; failed: number; risk: string
}

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true })
const waNumber = (phone: string) => phone.replace(/\D/g, "").replace(/^(88)?0?/, "880")

export default function ConfirmQueue({ orders, total }: { orders: Row[]; total: number }) {
  const router = useRouter()
  const [busy, setBusy] = useState("")
  const [done, setDone] = useState<string[]>([])

  async function act(id: string, url: string, method: string, body: object, success: string, remove: boolean) {
    setBusy(id)
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return void toast.error(data.error || "Could not save")
      toast.success(success)
      if (remove) setDone((d) => [...d, id])
      router.refresh()
    } catch {
      toast.error("Could not reach the server")
    } finally {
      setBusy("")
    }
  }

  const list = orders.filter((o) => !done.includes(o.id))
  if (!list.length) return <p className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">No orders are waiting for a call.</p>

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{total - done.length} waiting{total > orders.length ? `, showing the oldest ${orders.length}` : ""}</p>
      {list.map((o) => {
        const message = `Assalamu alaikum ${o.name}, this is Mini Bunny. Please confirm your order ${o.number}: ${o.items.join(", ")}. Total ৳${o.total.toLocaleString()}. Address: ${o.address}. Reply YES to confirm.`
        return (
          <article key={o.id} className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{o.name || "No name"} <span className="font-normal text-muted-foreground">{o.phone}</span></p>
                <p className="text-sm text-muted-foreground">{o.address}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-lg font-extrabold">৳{o.total.toLocaleString()}</p>
                <Link href={`/admin/orders/${o.id}`} className="text-sm font-semibold text-primary hover:underline">{o.number}</Link>
              </div>
            </div>
            <ul className="text-sm">{o.items.map((x, i) => <li key={i}>{x}</li>)}</ul>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>Ordered {when(o.placed)}</span>
              <span>{o.method}</span>
              <span className={cn(o.risk === "HIGH" && "font-bold text-danger")}>{o.delivered + o.failed ? `Earlier: ${o.delivered} delivered, ${o.failed} cancelled or returned` : "First order"}</span>
              {o.tries > 0 && <span className="font-bold text-warning">No answer {o.tries} {o.tries === 1 ? "time" : "times"}, last {when(o.lastTry!)}</span>}
            </p>
            <div className="flex flex-wrap gap-2">
              {o.phone && <>
                <a href={`tel:${o.phone}`} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:border-primary"><Phone className="h-4 w-4" />Call</a>
                <a href={`https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:border-primary"><MessageCircle className="h-4 w-4" />WhatsApp</a>
              </>}
              <Button disabled={busy === o.id} onClick={() => act(o.id, `/api/admin/orders/${o.id}/status`, "PATCH", { status: "CONFIRMED" }, `${o.number} confirmed`, true)}><Check className="h-4 w-4" />Confirmed</Button>
              <Button variant="outline" disabled={busy === o.id} onClick={() => act(o.id, `/api/admin/orders/${o.id}/call-attempt`, "POST", {}, "Noted: no answer", false)}><PhoneMissed className="h-4 w-4" />No answer</Button>
              <Button variant="ghost" className="text-danger" disabled={busy === o.id} onClick={async () => {
                if (await confirmDialog({ title: `Cancel ${o.number}?`, description: "The items go back into stock. The customer is not messaged.", confirmLabel: "Cancel order", tone: "danger" }))
                  act(o.id, `/api/admin/orders/${o.id}/cancel`, "POST", { reason: "Not confirmed on phone" }, `${o.number} cancelled`, true)
              }}><X className="h-4 w-4" />Cancel order</Button>
            </div>
          </article>
        )
      })}
    </div>
  )
}
