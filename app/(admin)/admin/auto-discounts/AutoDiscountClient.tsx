"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { Field } from "@/components/admin/ui/Field"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Percent } from "lucide-react"

const RULE_LABELS: Record<string, string> = {
  BUY_X_GET_PERCENT: "Buy X of same product",
  SPEND_X_GET_PERCENT: "Spend X in cart",
  BUY_X_ITEMS_GET_PERCENT: "Buy X items total",
}

type AutoDiscount = {
  id: string; name: string; ruleType: string
  thresholdQty: number | null; thresholdAmt: number | null
  discountPct: number; isActive: boolean; endsAt: string | null
}

export function AutoDiscountClient({ data }: { data: AutoDiscount[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [ruleType, setRuleType] = useState("SPEND_X_GET_PERCENT")
  const [thresholdQty, setThresholdQty] = useState("")
  const [thresholdAmt, setThresholdAmt] = useState("")
  const [discountPct, setDiscountPct] = useState("")
  const [endsAt, setEndsAt] = useState("")
  const [saving, setSaving] = useState(false)

  function ruleHint() {
    if (ruleType === "BUY_X_GET_PERCENT") return "Min quantity of the same product"
    if (ruleType === "SPEND_X_GET_PERCENT") return "Min cart subtotal (৳)"
    return "Min total items in cart"
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch("/api/admin/auto-discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, ruleType,
          thresholdQty: ruleType !== "SPEND_X_GET_PERCENT" ? thresholdQty : null,
          thresholdAmt: ruleType === "SPEND_X_GET_PERCENT" ? thresholdAmt : null,
          discountPct, endsAt: endsAt || null,
        }),
      })
      if (res.ok) { toast.success("Discount created"); setOpen(false); router.refresh() }
      else { const d = await res.json(); toast.error(d.error) }
    } finally { setSaving(false) }
  }

  async function toggle(id: string, current: boolean) {
    const res = await apiAction(`/api/admin/auto-discounts/${id}`, { method: "PATCH", body: { isActive: !current }, success: current ? "Discount turned off" : "Discount turned on", error: "Could not update the discount" })
    if (res.ok) router.refresh()
  }

  async function del(id: string) {
    if (!(await confirmDialog({ title: "Delete this discount rule?", description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/auto-discounts/${id}`, { method: "DELETE", success: "Discount deleted", error: "Could not delete" })
    if (res.ok) router.refresh()
  }

  const pg = usePagination(data, 20)

  return (
    <div className="space-y-4">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button className="gap-2"><Percent className="h-4 w-4" /> New discount</Button>} />
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New automatic discount</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-4">
            <div>
              <Field label="Rule Name">
                <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Buy 2 Get 10% Off" />
              </Field>
            </div>
            <div>
              <label className="text-sm font-medium">Rule Type</label>
              <Select value={ruleType} onValueChange={(v) => setRuleType(v || "SPEND_X_GET_PERCENT")}>
                <SelectTrigger aria-label="Rule Type"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(RULE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <p className="text-sm font-semibold">{ruleHint()}</p>
              {ruleType === "SPEND_X_GET_PERCENT"
                ? <Input aria-label={ruleHint()} required type="number" min="1" value={thresholdAmt} onChange={(e) => setThresholdAmt(e.target.value)} placeholder="e.g. 2000" />
                : <Input aria-label={ruleHint()} required type="number" min="1" value={thresholdQty} onChange={(e) => setThresholdQty(e.target.value)} placeholder="e.g. 2" />}
            </div>
            <div>
              <Field label="Discount (%)">
                <Input required type="number" min="1" max="100" value={discountPct} onChange={(e) => setDiscountPct(e.target.value)} placeholder="e.g. 10" />
              </Field>
            </div>
            <div>
              <Field label="Ends on (optional)">
                <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
              </Field>
            </div>
            <Button type="submit" className="w-full" disabled={saving}>{saving ? "Creating..." : "Create Rule"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <div className="rounded-md border bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Rule</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Threshold</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="h-24 text-center">No auto discount rules yet.</TableCell></TableRow>
            ) : pg.pageItems.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="font-medium">{d.name}</TableCell>
                <TableCell data-label="Type" className="text-sm text-muted-foreground">{RULE_LABELS[d.ruleType] || d.ruleType}</TableCell>
                <TableCell data-label="Threshold" className="font-mono text-sm">
                  {d.ruleType === "SPEND_X_GET_PERCENT" ? `৳${d.thresholdAmt?.toLocaleString()}` : `${d.thresholdQty} items`}
                </TableCell>
                <TableCell data-label="Discount" className="font-mono font-bold text-success">{d.discountPct}% off</TableCell>
                <TableCell data-label="Status">
                  <StatusBadge status={d.isActive ? "ACTIVE" : "INACTIVE"} />{d.endsAt && <span className="block text-xs text-muted-foreground">Ends {new Date(d.endsAt).toLocaleDateString()}</span>}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button variant="outline" size="sm" onClick={() => toggle(d.id, d.isActive)}>
                    {d.isActive ? "Disable" : "Enable"}
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => del(d.id)}>Delete</Button>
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
