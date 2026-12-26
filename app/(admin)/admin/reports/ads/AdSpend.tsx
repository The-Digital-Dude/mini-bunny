"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/admin/ui/Button"
import { controlClass, Field } from "@/components/admin/ui/Field"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"

type Spend = { id: string; amount: number; date: string; note: string }

export default function AdSpend({ targets, spends }: { targets: string[]; spends: Spend[] }) {
  const router = useRouter()
  const [amount, setAmount] = useState("")
  const [target, setTarget] = useState(targets[0])
  const [date, setDate] = useState(() => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }))
  const [busy, setBusy] = useState(false)

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!(Number(amount) > 0)) return toast.error("Enter what you spent")
    setBusy(true)
    const res = await fetch("/api/admin/expenses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category: "Ads", amount, date, note: target }) }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return toast.error("Could not save")
    setAmount("")
    router.refresh()
  }

  async function remove(s: Spend) {
    if (!(await confirmDialog({ title: `Delete ৳${s.amount} ad spend?`, confirmLabel: "Delete", tone: "danger" }))) return
    const res = await fetch(`/api/admin/expenses/${s.id}`, { method: "DELETE" }).catch(() => null)
    if (!res?.ok) return toast.error("Could not delete")
    router.refresh()
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <form onSubmit={add} className="grid gap-3 md:grid-cols-[1fr_1fr_2fr_auto] md:items-end">
        <Field label="Spent ৳"><input className={controlClass} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="On"><input type="date" className={controlClass} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Ads that sent people to"><select className={controlClass} value={target} onChange={(e) => setTarget(e.target.value)}>{targets.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Button type="submit" loading={busy}>Add spend</Button>
      </form>
      {spends.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-medium">{spends.length} spend entries</summary>
          {spends.map((s) => (
            <div key={s.id} className="flex items-center gap-3 border-t border-border py-2 text-sm">
              <span className="mr-auto">{new Date(s.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · ৳{s.amount.toLocaleString()} · {s.note}</span>
              <Button size="sm" variant="ghost" onClick={() => remove(s)}>Delete</Button>
            </div>
          ))}
        </details>
      )}
    </div>
  )
}
