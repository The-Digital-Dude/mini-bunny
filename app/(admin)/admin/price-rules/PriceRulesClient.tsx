"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { Field } from "@/components/admin/ui/Field"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PlusCircle, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"

type PriceRule = {
  id: string; name: string; type: string; productId: string | null
  tagName: string | null; minQty: number | null; discountType: string
  discountValue: number; isActive: boolean
  product: { id: string; name: string } | null
}

function emptyForm() {
  return { name: "", type: "TAG_DISCOUNT", productId: "", tagName: "", minQty: "", discountType: "PERCENTAGE", discountValue: "", isActive: true }
}

export default function PriceRulesClient({ data }: { data: PriceRule[] }) {
  const [rules, setRules] = useState(data)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<PriceRule | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)

  function openCreate() { setEditing(null); setForm(emptyForm()); setOpen(true) }
  function openEdit(r: PriceRule) {
    setEditing(r)
    setForm({
      name: r.name, type: r.type, productId: r.productId || "", tagName: r.tagName || "",
      minQty: r.minQty?.toString() || "", discountType: r.discountType,
      discountValue: r.discountValue.toString(), isActive: r.isActive,
    })
    setOpen(true)
  }

  async function handleSave() {
    if (!form.name || !form.discountValue) { toast.error("Name and discount value required"); return }
    setSaving(true)
    const url = editing ? `/api/admin/price-rules/${editing.id}` : "/api/admin/price-rules"
    const method = editing ? "PATCH" : "POST"
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) })
    setSaving(false)
    if (!res.ok) { toast.error("Failed to save"); return }
    toast.success(editing ? "Rule updated" : "Rule created")
    setOpen(false)
    const listRes = await fetch("/api/admin/price-rules")
    setRules(await listRes.json())
  }

  async function handleDelete(id: string) {
    if (!(await confirmDialog({ title: "Delete this price rule?", description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/price-rules/${id}`, { method: "DELETE", success: "Price rule deleted", error: "Could not delete" })
    if (res.ok) setRules(xs => xs.filter(x => x.id !== id))
  }

  async function toggleActive(r: PriceRule) {
    const res = await apiAction(`/api/admin/price-rules/${r.id}`, { method: "PATCH", body: { ...r, isActive: !r.isActive }, error: "Could not update" })
    if (res.ok) setRules(xs => xs.map(x => x.id === r.id ? { ...x, isActive: !x.isActive } : x))
  }

  const typeLabel = (t: string) => ({ TAG_DISCOUNT: "Customer tag", QTY_TIER: "Buy more, pay less", MEMBER_PRICE: "Member price" }[t] || t)

  const pg = usePagination(rules, 20)

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreate}><PlusCircle className="w-4 h-4 mr-2" />New Rule</Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Price Rule" : "Create Price Rule"}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <Field label="Name" required>
                <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="VIP 15% off" />
              </Field>
            </div>
            <div>
              <label className="text-sm font-medium">Rule type</label>
              <Select value={form.type} onValueChange={v => setForm({ ...form, type: v ?? form.type })}>
                <SelectTrigger aria-label="Rule type"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="TAG_DISCOUNT">Customer tag discount</SelectItem>
                  <SelectItem value="QTY_TIER">Buy more, pay less</SelectItem>
                  <SelectItem value="MEMBER_PRICE">Member price</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.type === "TAG_DISCOUNT" && (
              <div>
                <Field label="Customer tag">
                  <Input value={form.tagName} onChange={e => setForm({ ...form, tagName: e.target.value })} placeholder="VIP" />
                </Field>
              </div>
            )}
            {form.type === "QTY_TIER" && (
              <div>
                <Field label="Minimum quantity">
                  <Input type="number" value={form.minQty} onChange={e => setForm({ ...form, minQty: e.target.value })} placeholder="5" />
                </Field>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Discount type</label>
                <Select value={form.discountType} onValueChange={v => setForm({ ...form, discountType: v ?? form.discountType })}>
                  <SelectTrigger aria-label="Discount type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                    <SelectItem value="FLAT">Flat amount (৳)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Field label="Discount value" required>
                  <Input type="number" value={form.discountValue} onChange={e => setForm({ ...form, discountValue: e.target.value })} placeholder="15" />
                </Field>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch aria-label="Active" checked={form.isActive} onCheckedChange={v => setForm({ ...form, isActive: v })} />
              <label className="text-sm">Active</label>
            </div>
            <Button className="w-full" onClick={handleSave} disabled={saving}>{saving ? "Saving..." : editing ? "Update" : "Create Rule"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="rounded-md border bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Rule</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Condition</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rules.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No price rules yet.</TableCell></TableRow>}
            {pg.pageItems.map(r => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell data-label="Type"><Badge variant="outline" className="text-xs">{typeLabel(r.type)}</Badge></TableCell>
                <TableCell data-label="Condition" className="text-sm text-muted-foreground">
                  {r.tagName ? `Tag: ${r.tagName}` : r.minQty ? `At least ${r.minQty} items` : "—"}
                </TableCell>
                <TableCell data-label="Discount" className="text-sm font-medium">
                  {r.discountType === "PERCENTAGE" ? `${r.discountValue}%` : `৳${r.discountValue}`}
                </TableCell>
                <TableCell data-label="Active"><Switch aria-label={`${r.name} is on`} checked={r.isActive} onCheckedChange={() => toggleActive(r)} /></TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button aria-label="Edit" size="sm" variant="ghost" onClick={() => openEdit(r)}><Pencil className="w-4 h-4" /></Button>
                    <Button aria-label="Delete" size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(r.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
