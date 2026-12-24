"use client"

import { Field } from "@/components/admin/ui/Field"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PlusCircle, Users, Wallet } from "lucide-react"
import { toast } from "sonner"
import { StatCard } from "@/components/admin/ui/StatCard"

type Credit = { id: string; userId: string; balance: number; user: { name: string | null; email: string } }
type Customer = { id: string; name: string | null; email: string }

export default function StoreCreditClient({ data, customers }: { data: Credit[]; customers: Customer[] }) {
  const [credits, setCredits] = useState(data)
  const pg = usePagination(credits, 20)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ userId: "", amount: "", reason: "", type: "CREDIT" })
  const [saving, setSaving] = useState(false)

  async function handleSubmit() {
    if (!form.userId || !form.amount) { toast.error("Customer and amount required"); return }
    const who = customers.find((c) => c.id === form.userId)
    const adding = form.type === "CREDIT"
    if (!(await confirmDialog({ title: `${adding ? "Add" : "Deduct"} ৳${Number(form.amount).toLocaleString()} store credit?`, description: `Customer: ${who?.name || who?.email}`, confirmLabel: adding ? "Add credit" : "Deduct", tone: adding ? "default" : "danger" }))) return
    setSaving(true)
    const res = await apiAction("/api/admin/store-credit", { body: form, success: adding ? "Store credit added" : "Store credit deducted", error: "Could not update store credit" })
    setSaving(false)
    if (!res.ok) return
    setOpen(false)
    const listRes = await fetch("/api/admin/store-credit")
    setCredits(await listRes.json())
  }

  const totalOutstanding = credits.reduce((s, c) => s + Number(c.balance), 0)

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard title="Customers with credit" value={credits.length} icon={Users} />
        <StatCard title="Total unspent" value={`৳${totalOutstanding.toLocaleString()}`} icon={Wallet} />
      </div>

      <div className="flex justify-end">
        <Button onClick={() => setOpen(true)}><PlusCircle className="w-4 h-4 mr-2" />Add or deduct credit</Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add or deduct store credit</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <label className="text-sm font-medium">Customer</label>
              <Select value={form.userId} onValueChange={v => setForm({ ...form, userId: v ?? form.userId })}>
                <SelectTrigger aria-label="Customer"><SelectValue placeholder="Select customer" /></SelectTrigger>
                <SelectContent>
                  {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.name || c.email} — {c.email}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Type</label>
                <Select value={form.type} onValueChange={v => setForm({ ...form, type: v ?? form.type })}>
                  <SelectTrigger aria-label="Type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CREDIT">Add credit</SelectItem>
                    <SelectItem value="DEBIT">Deduct credit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Field label="Amount (৳)">
                  <Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="200" />
                </Field>
              </div>
            </div>
            <div>
              <Field label="Reason">
                <Input value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Refund goodwill / Loyalty reward" />
              </Field>
            </div>
            <Button className="w-full" onClick={handleSubmit} disabled={saving}>{saving ? "Saving..." : "Apply"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="rounded-md border bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {credits.length === 0 && <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">No store credits issued yet.</TableCell></TableRow>}
            {pg.pageItems.map(c => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.user.name || "—"}</TableCell>
                <TableCell data-label="Email" className="text-muted-foreground text-sm">{c.user.email}</TableCell>
                <TableCell data-label="Balance" className={`font-mono font-bold ${Number(c.balance) > 0 ? "text-success" : "text-muted-foreground"}`}>৳{Number(c.balance).toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager {...pg} onPage={pg.setPage} />
      </div>
    </div>
  )
}
