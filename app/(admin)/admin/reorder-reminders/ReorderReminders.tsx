"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Check, MessageCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Reminder } from "@/lib/reorderReminders"

type Props = { due: Reminder[]; total: number; page: number; pages: number; categories: { slug: string; name: string }[]; days: Record<string, number>; emailOn: boolean }

function whatsapp(r: Reminder) {
  const links = r.items.map((i) => `${i.name}: https://www.minibunnybd.com/shop/${i.slug}`).join("\n")
  const text = `আসসালামু আলাইকুম ${r.name}, Mini Bunny থেকে বলছি। আপনার আগের অর্ডারের পণ্য হয়তো শেষ হয়ে আসছে। আবার লাগলে জানাবেন:\n${links}`
  return `https://wa.me/88${r.phone.replace(/\D/g, "").slice(-11)}?text=${encodeURIComponent(text)}`
}

export default function ReorderReminders({ due, total, page, pages, categories, days, emailOn }: Props) {
  const router = useRouter()
  const [form, setForm] = useState<Record<string, string>>(Object.fromEntries(Object.entries(days).map(([k, v]) => [k, String(v)])))
  const [email, setEmail] = useState(emailOn)
  const [busy, setBusy] = useState("")

  async function post(body: object, key: string, ok: string) {
    setBusy(key)
    const res = await fetch("/api/admin/reorder-reminders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null)
    setBusy("")
    if (!res?.ok) return toast.error("Could not save")
    toast.success(ok)
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <details className="rounded-2xl border border-border bg-card p-4 shadow-bunny-soft">
        <summary className="cursor-pointer font-bold">When to remind</summary>
        <p className="mt-3 text-sm text-muted-foreground">Days after delivery, for each category that runs out. Leave the others empty.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <label key={c.slug} className="flex items-center justify-between gap-3 text-sm">
              {c.name}
              <input type="number" min={1} max={365} value={form[c.slug] ?? ""} onChange={(e) => setForm({ ...form, [c.slug]: e.target.value })} className="h-10 w-24 rounded-xl border border-border bg-background px-3" />
            </label>
          ))}
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} />
          Also email customers who gave an email address, once per order
        </label>
        <Button className="mt-4" disabled={busy === "rules"} onClick={() => post({ days: form, emailOn: email }, "rules", "Saved")}>Save</Button>
      </details>

      <p className="text-sm font-semibold">{total} due now</p>
      {!total && <p className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">Nobody is due. Only delivered orders are counted.</p>}
      <ul className="space-y-3">
        {due.map((r) => (
          <li key={r.orderId} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft">
            <div className="min-w-0">
              <p className="font-bold">{r.name} · {r.phone}</p>
              <p className="text-sm">{r.items.map((i) => i.name).join(", ")}</p>
              <p className="text-xs text-muted-foreground">
                <Link href={`/admin/orders/${r.orderId}`} className="font-semibold text-primary">{r.orderNumber}</Link> · delivered {r.daysAgo} days ago
              </p>
            </div>
            <div className="flex gap-2">
              <a href={whatsapp(r)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground">
                <MessageCircle className="h-4 w-4" />WhatsApp
              </a>
              <Button variant="outline" disabled={busy === r.orderId} onClick={() => post({ done: r.orderId }, r.orderId, "Removed from the list")}>
                <Check className="h-4 w-4" />Done
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-4 text-sm font-semibold">
          {page > 1 && <Link href={`?page=${page - 1}`}>← Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={`?page=${page + 1}`}>Next →</Link>}
        </div>
      )}
    </div>
  )
}
