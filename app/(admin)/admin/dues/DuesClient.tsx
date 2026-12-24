"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { buildWaLink } from "@/lib/whatsapp"
import { CHANNEL_COLOR, CHANNEL_LABEL } from "@/lib/channels"

type Group = { phone: string; name: string; due: number; orders: { id: string; orderNumber: string; total: number; paid: number; due: number; date: string; channel: string }[] }
const money = (n: number) => `৳${Math.round(n).toLocaleString()}`

export default function DuesClient({ customers }: { customers: Group[] }) {
  const router = useRouter()
  const [pay, setPay] = useState<Record<string, string>>({})
  const [method, setMethod] = useState("CASH")
  const [busy, setBusy] = useState<string | null>(null)
  const totalDue = customers.reduce((s, c) => s + c.due, 0)

  async function record(orderId: string) {
    const amount = Number(pay[orderId])
    if (!amount) return toast.error("Enter an amount")
    setBusy(orderId)
    const res = await fetch(`/api/admin/orders/${orderId}/payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, method }),
    })
    const data = await res.json()
    setBusy(null)
    if (!res.ok) return toast.error(data.error || "Failed")
    toast.success("Payment recorded")
    setPay((p) => ({ ...p, [orderId]: "" }))
    router.refresh()
  }

  const pg = usePagination(customers, 20)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer dues"
        description="Unpaid balances (baki) on counter and chat orders, grouped by phone number. COD orders are not listed."
        actions={
          <div className="rounded-xl border border-warning-line bg-warning-soft px-4 py-2 text-right">
            <p className="text-xs text-muted-foreground">Total due</p>
            <p className="text-2xl font-extrabold text-warning">{money(totalDue)}</p>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Receive via</span>
        {["CASH", "BKASH", "NAGAD", "ROCKET"].map((m) => (
          <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={`min-h-10 rounded-full border px-4 text-xs font-semibold ${method === m ? "bg-primary text-primary-foreground" : "bg-card"}`}>{m === "CASH" ? "Cash" : m[0] + m.slice(1).toLowerCase()}</button>
        ))}
      </div>

      {customers.length === 0 && <div className="rounded-2xl border border-border bg-card shadow-bunny-soft p-8 text-center text-muted-foreground">No dues. Everyone is paid up.</div>}

      {pg.pageItems.map((c) => (
        <div key={c.phone} className="rounded-2xl border border-border bg-card shadow-bunny-soft">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
            <div>
              <p className="font-semibold">{c.name}</p>
              <p className="text-xs text-muted-foreground">{c.phone}</p>
            </div>
            <div className="flex items-center gap-3">
              <p className="text-lg font-extrabold text-warning">{money(c.due)}</p>
              <a
                target="_blank"
                rel="noreferrer"
                href={buildWaLink(c.phone, `Assalamu alaikum ${c.name}, this is a friendly reminder from Mini Bunny: you have a balance of ${money(c.due)}. Thank you!`)}
                className="rounded-lg bg-success px-3 py-1.5 text-xs font-semibold text-white"
              >
                WhatsApp reminder
              </a>
            </div>
          </div>
          <div className="divide-y">
            {c.orders.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <div>
                  <a href={`/admin/orders/${o.id}`} className="font-mono hover:underline">{o.orderNumber}</a>
                  <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${CHANNEL_COLOR[o.channel] || CHANNEL_COLOR.OTHER}`}>{CHANNEL_LABEL[o.channel] || o.channel}</span>
                  <p className="text-xs text-muted-foreground">{new Date(o.date).toLocaleDateString("en-GB")} · total {money(o.total)} · paid {money(o.paid)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-warning">{money(o.due)}</span>
                  <input type="number" min={1} max={o.due} placeholder="Amount" aria-label="Amount" value={pay[o.id] || ""} onChange={(e) => setPay({ ...pay, [o.id]: e.target.value })} className="h-9 w-24 rounded-lg border px-2 text-sm" />
                  <button onClick={() => setPay({ ...pay, [o.id]: String(o.due) })} className="text-xs underline">full</button>
                  <button disabled={busy === o.id} onClick={() => record(o.id)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Record</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
