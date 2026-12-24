"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { Field } from "@/components/admin/ui/Field"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { bdDateTimeInput } from "@/lib/bdTime"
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
import { Zap } from "lucide-react"

type FlashSale = {
  id: string; name: string; discountType: string; discountValue: number
  scope: string; targetName: string; startsAt: string; endsAt: string; isActive: boolean
}

function isLive(s: FlashSale) {
  const now = Date.now()
  return s.isActive && new Date(s.startsAt).getTime() <= now && new Date(s.endsAt).getTime() >= now
}

export function FlashSaleClient({
  data,
  products,
  categories,
}: {
  data: FlashSale[]
  products: { id: string; name: string }[]
  categories: { id: string; name: string }[]
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [discountType, setDiscountType] = useState("PERCENTAGE")
  const [discountValue, setDiscountValue] = useState("")
  const [scope, setScope] = useState("SITEWIDE")
  const [productId, setProductId] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [startsAt, setStartsAt] = useState(bdDateTimeInput())
  const [endsAt, setEndsAt] = useState("")
  const [saving, setSaving] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch("/api/admin/flash-sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, discountType, discountValue, scope, productId, categoryId, startsAt, endsAt }),
      })
      if (res.ok) {
        toast.success("Flash sale created")
        setOpen(false)
        router.refresh()
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to create")
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(id: string, current: boolean) {
    const res = await apiAction(`/api/admin/flash-sales/${id}`, { method: "PATCH", body: { isActive: !current }, success: current ? "Sale turned off" : "Sale turned on", error: "Could not update the sale" })
    if (res.ok) router.refresh()
  }

  async function handleDelete(id: string) {
    if (!(await confirmDialog({ title: "Delete this flash sale?", description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/flash-sales/${id}`, { method: "DELETE", success: "Flash sale deleted", error: "Could not delete the sale" })
    if (res.ok) router.refresh()
  }

  const pg = usePagination(data, 20)

  return (
    <div className="space-y-4">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button className="gap-2"><Zap className="h-4 w-4" /> New Flash Sale</Button>} />
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Create Flash Sale</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-4">
            <div>
              <Field label="Sale Name">
                <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Eid Mega Sale" />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Discount Type</label>
                <Select value={discountType} onValueChange={(v) => setDiscountType(v || "PERCENTAGE")}>
                  <SelectTrigger aria-label="Discount Type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                    <SelectItem value="FLAT">Flat Amount (৳)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">Value</label>
                <Input required type="number" min="0" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder={discountType === "PERCENTAGE" ? "e.g. 20 for 20%" : "e.g. 200"} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Applies To</label>
              <Select value={scope} onValueChange={(v) => setScope(v || "SITEWIDE")}>
                <SelectTrigger aria-label="Applies To"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SITEWIDE">Entire Store</SelectItem>
                  <SelectItem value="CATEGORY">Specific Category</SelectItem>
                  <SelectItem value="PRODUCT">Specific Product</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {scope === "CATEGORY" && (
              <div>
                <label className="text-sm font-medium">Category</label>
                <Select value={categoryId} onValueChange={(v) => setCategoryId(v || "")}>
                  <SelectTrigger aria-label="Category"><SelectValue placeholder="Choose a category" /></SelectTrigger>
                  <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            {scope === "PRODUCT" && (
              <div>
                <label className="text-sm font-medium">Product</label>
                <Select value={productId} onValueChange={(v) => setProductId(v || "")}>
                  <SelectTrigger aria-label="Product"><SelectValue placeholder="Select product" /></SelectTrigger>
                  <SelectContent>{products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Field label="Starts At">
                  <Input required type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
                </Field>
              </div>
              <div>
                <Field label="Ends At">
                  <Input required type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
                </Field>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? "Creating..." : "Create Flash Sale"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <div className="rounded-md border bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>Applies to</TableHead>
              <TableHead>Ends</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="h-24 text-center">No flash sales yet.</TableCell></TableRow>
            ) : pg.pageItems.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell data-label="Discount" className="font-mono">
                  {s.discountType === "PERCENTAGE" ? `${s.discountValue}%` : `৳${s.discountValue}`} off
                </TableCell>
                <TableCell data-label="Applies to">{s.targetName}</TableCell>
                <TableCell data-label="Ends" className="text-sm text-muted-foreground">
                  {new Date(s.endsAt).toLocaleDateString("en-BD")}
                </TableCell>
                <TableCell data-label="Status">
                  {isLive(s)
                    ? <StatusBadge status="ACTIVE" label="Live now" />
                    : new Date(s.endsAt).getTime() < Date.now()
                    ? <StatusBadge status="EXPIRED" label="Ended" />
                    : s.isActive
                    ? <StatusBadge status="SCHEDULED" />
                    : <StatusBadge status="INACTIVE" label="Off" />}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button variant="outline" size="sm" onClick={() => toggleActive(s.id, s.isActive)}>
                    {s.isActive ? "Disable" : "Enable"}
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => handleDelete(s.id)}>Delete</Button>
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
