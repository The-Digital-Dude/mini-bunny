"use client"

import { Field } from "@/components/admin/ui/Field"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Copy, Trash2 } from "lucide-react"

type Affiliate = { id: string; name: string; email: string; code: string; commissionType: string; commissionValue: number; totalEarned: number; totalPaid: number; isActive: boolean; createdAt: string; _count: { clicks: number; conversions: number } }

const emptyForm = { name: "", email: "", code: "", commissionType: "PERCENTAGE", commissionValue: "10", isActive: true }

export default function AffiliatesClient({ data }: { data: Affiliate[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const pg = usePagination(data, 20)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch("/api/admin/affiliates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) })
      if (!res.ok) throw new Error((await res.json()).error)
      toast.success("Referral partner added")
      setOpen(false)
      router.refresh()
    } catch (e: any) { toast.error(e.message) }
    finally { setSaving(false) }
  }

  async function handleDelete(id: string) {
    if (!(await confirmDialog({ title: "Delete this referral partner?", description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/affiliates/${id}`, { method: "DELETE", success: "Referral partner deleted", error: "Could not delete" })
    if (res.ok) router.refresh()
  }

  function copyLink(code: string) {
    const url = `${window.location.origin}?ref=${code}`
    navigator.clipboard.writeText(url)
    toast.success("Link copied!")
  }

  const siteUrl = typeof window !== "undefined" ? window.location.origin : ""

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-2" /> Add referral partner</Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New referral partner</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-2">
            <div><Field label="Full Name">
  <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
</Field></div>
            <div><Field label="Email">
  <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
</Field></div>
            <div>
              <Field label="Referral code (unique)">
                <Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="JOHNDOE20" required />
              </Field>
              <p className="text-xs text-muted-foreground mt-1">Share link: ...?ref={form.code || "CODE"}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Commission Type</label>
                <Select value={form.commissionType} onValueChange={v => setForm({ ...form, commissionType: v ?? form.commissionType })}>
                  <SelectTrigger aria-label="Commission Type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                    <SelectItem value="FLAT">Flat Amount (৳)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Field label="Commission Value">
                  <Input type="number" value={form.commissionValue} onChange={e => setForm({ ...form, commissionValue: e.target.value })} />
                </Field>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={saving}>{saving ? "Creating..." : "Create"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <div className="rounded-md border bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Commission</TableHead>
              <TableHead>Clicks</TableHead>
              <TableHead>Orders</TableHead>
              <TableHead>Earned</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No referral partners yet</TableCell></TableRow>}
            {pg.pageItems.map(a => (
              <TableRow key={a.id}>
                <TableCell><div className="font-medium">{a.name}</div><div className="text-xs text-muted-foreground">{a.email}</div></TableCell>
                <TableCell data-label="Code">
                  <div className="flex items-center gap-1.5">
                    <code className="bg-muted px-2 py-0.5 rounded text-sm font-bold">{a.code}</code>
                    <Button variant="ghost" size="sm" className="h-10 w-10 p-0" aria-label="Copy referral link" onClick={() => copyLink(a.code)}><Copy className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
                <TableCell data-label="Commission" className="text-sm">{a.commissionType === "PERCENTAGE" ? `${a.commissionValue}%` : `৳${a.commissionValue}`}</TableCell>
                <TableCell data-label="Clicks" className="text-sm">{a._count.clicks}</TableCell>
                <TableCell data-label="Orders" className="text-sm">{a._count.conversions}</TableCell>
                <TableCell data-label="Earned" className="font-mono text-sm">৳{Number(a.totalEarned).toLocaleString()}</TableCell>
                <TableCell data-label="Status"><StatusBadge status={a.isActive ? "ACTIVE" : "PAUSED"} /></TableCell>
                <TableCell><Button aria-label="Delete" variant="ghost" size="sm" onClick={() => handleDelete(a.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager {...pg} onPage={pg.setPage} />
      </div>
    </div>
  )
}
