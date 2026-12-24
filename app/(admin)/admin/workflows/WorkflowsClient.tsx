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
import { PlusCircle, Pencil, Trash2, Play } from "lucide-react"
import { toast } from "sonner"

const TRIGGERS = [
  { value: "ORDER_PLACED", label: "Order placed" },
  { value: "ORDER_STATUS_CHANGED", label: "Order status changed" },
  { value: "PAYMENT_RECEIVED", label: "Payment received" },
  { value: "REVIEW_LEFT", label: "Review left" },
  { value: "CUSTOMER_REGISTERED", label: "Customer registered" },
  { value: "ABANDONED_CART", label: "Cart abandoned" },
  { value: "RETURN_APPROVED", label: "Return approved" },
]

const ACTION_TYPES = [
  { value: "SEND_EMAIL", label: "Send email" },
  { value: "ADD_TAG", label: "Add customer tag" },
  { value: "REMOVE_TAG", label: "Remove customer tag" },
  { value: "ADD_STORE_CREDIT", label: "Issue store credit" },
  { value: "NOTIFY_ADMIN", label: "Notify admin" },
]

type Workflow = {
  id: string; name: string; description: string | null; trigger: string
  conditions: any[]; actions: any[]; isActive: boolean; runCount: number
  _count: { runs: number }
}

function emptyForm() {
  return { name: "", description: "", trigger: "ORDER_PLACED", conditions: [] as any[], actions: [] as any[], isActive: true }
}

export default function WorkflowsClient({ data }: { data: Workflow[] }) {
  const [workflows, setWorkflows] = useState(data)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Workflow | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const pg = usePagination<any>(workflows, 20)

  function openCreate() { setEditing(null); setForm(emptyForm()); setOpen(true) }
  function openEdit(w: Workflow) {
    setEditing(w)
    setForm({ name: w.name, description: w.description || "", trigger: w.trigger, conditions: w.conditions, actions: w.actions, isActive: w.isActive })
    setOpen(true)
  }

  function addAction() {
    setForm(f => ({ ...f, actions: [...f.actions, { type: "SEND_EMAIL", config: {} }] }))
  }
  function updateAction(idx: number, field: string, val: string) {
    setForm(f => {
      const actions = [...f.actions]
      if (field === "type") actions[idx] = { type: val, config: {} }
      else actions[idx] = { ...actions[idx], config: { ...actions[idx].config, [field]: val } }
      return { ...f, actions }
    })
  }
  function removeAction(idx: number) {
    setForm(f => ({ ...f, actions: f.actions.filter((_, i) => i !== idx) }))
  }

  async function handleSave() {
    if (!form.name) { toast.error("Name required"); return }
    setSaving(true)
    const url = editing ? `/api/admin/workflows/${editing.id}` : "/api/admin/workflows"
    const method = editing ? "PUT" : "POST"
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) })
    setSaving(false)
    if (!res.ok) { toast.error("Failed to save"); return }
    toast.success(editing ? "Automation updated" : "Automation created")
    setOpen(false)
    const listRes = await fetch("/api/admin/workflows")
    setWorkflows(await listRes.json())
  }

  async function handleDelete(id: string) {
    if (!(await confirmDialog({ title: "Delete this automation?", description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/workflows/${id}`, { method: "DELETE", success: "Automation deleted", error: "Could not delete" })
    if (res.ok) setWorkflows(xs => xs.filter(x => x.id !== id))
  }

  async function toggleActive(w: Workflow) {
    const res = await apiAction(`/api/admin/workflows/${w.id}`, { method: "PUT", body: { ...w, isActive: !w.isActive }, error: "Could not update" })
    if (res.ok) setWorkflows(xs => xs.map(x => x.id === w.id ? { ...x, isActive: !x.isActive } : x))
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreate}><PlusCircle className="w-4 h-4 mr-2" />New automation</Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit automation" : "New automation"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Name" required>
                  <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Send thank-you email after order" />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium">When</label>
                <Select value={form.trigger} onValueChange={v => setForm({ ...form, trigger: v ?? form.trigger })}>
                  <SelectTrigger aria-label="When"><SelectValue /></SelectTrigger>
                  <SelectContent>{TRIGGERS.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold">What happens</p>
                <Button size="sm" variant="outline" onClick={addAction}><PlusCircle className="w-3 h-3 mr-1" />Add action</Button>
              </div>
              {form.actions.map((action, idx) => (
                <div key={idx} className="border rounded-lg p-3 space-y-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Select value={action.type} onValueChange={v => updateAction(idx, "type", v ?? action.type)}>
                      <SelectTrigger aria-label={`Action ${idx + 1}`} className="flex-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{ACTION_TYPES.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent>
                    </Select>
                    <button type="button" aria-label="Remove action" onClick={() => removeAction(idx)} className="inline-flex h-10 w-10 items-center justify-center text-danger"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  {action.type === "SEND_EMAIL" && (
                    <Input aria-label="Email message / note" placeholder="Email message / note" value={action.config.message || ""} onChange={e => updateAction(idx, "message", e.target.value)} />
                  )}
                  {(action.type === "ADD_TAG" || action.type === "REMOVE_TAG") && (
                    <Input aria-label="Tag name (e.g. VIP)" placeholder="Tag name (e.g. VIP)" value={action.config.tag || ""} onChange={e => updateAction(idx, "tag", e.target.value)} />
                  )}
                  {action.type === "ADD_STORE_CREDIT" && (
                    <div className="grid grid-cols-2 gap-2">
                      <Input type="number" aria-label="Amount (৳)" placeholder="Amount (৳)" value={action.config.amount || ""} onChange={e => updateAction(idx, "amount", e.target.value)} />
                      <Input aria-label="Reason" placeholder="Reason" value={action.config.reason || ""} onChange={e => updateAction(idx, "reason", e.target.value)} />
                    </div>
                  )}
                  {action.type === "NOTIFY_ADMIN" && (
                    <Input aria-label="Message to log" placeholder="Message to log" value={action.config.message || ""} onChange={e => updateAction(idx, "message", e.target.value)} />
                  )}
                </div>
              ))}
              {form.actions.length === 0 && <p className="text-sm text-muted-foreground text-center py-3">No actions yet — add at least one.</p>}
            </div>

            <div className="flex items-center gap-2">
              <Switch aria-label="Active" checked={form.isActive} onCheckedChange={v => setForm({ ...form, isActive: v })} />
              <label className="text-sm">Active</label>
            </div>
            <Button className="w-full" onClick={handleSave} disabled={saving}>{saving ? "Saving..." : editing ? "Update" : "Create"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="rounded-md border bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Automation</TableHead>
              <TableHead>When</TableHead>
              <TableHead>Actions</TableHead>
              <TableHead>Runs</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Edit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {workflows.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No automations yet.</TableCell></TableRow>}
            {pg.pageItems.map(w => (
              <TableRow key={w.id}>
                <TableCell className="font-medium">{w.name}</TableCell>
                <TableCell data-label="When"><Badge variant="outline" className="text-xs">{TRIGGERS.find(t => t.value === w.trigger)?.label || w.trigger}</Badge></TableCell>
                <TableCell className="text-sm text-muted-foreground">{w.actions.length} action{w.actions.length !== 1 ? "s" : ""}</TableCell>
                <TableCell data-label="Runs" className="text-sm">{w._count.runs}</TableCell>
                <TableCell data-label="Active"><Switch aria-label={`${w.name} is on`} checked={w.isActive} onCheckedChange={() => toggleActive(w)} /></TableCell>
                <TableCell data-label="Edit" className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button aria-label="Edit" size="sm" variant="ghost" onClick={() => openEdit(w)}><Pencil className="w-4 h-4" /></Button>
                    <Button aria-label="Delete" size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(w.id)}><Trash2 className="w-4 h-4" /></Button>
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
