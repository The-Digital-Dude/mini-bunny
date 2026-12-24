"use client"

import { Field } from "@/components/admin/ui/Field"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { toast } from "sonner"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"

type Coupon = {
  id: string
  code: string
  type: string
  value: number
  minOrderAmount: number | null
  maxUses: number | null
  usedCount: number
  isActive: boolean
  showOnHome: boolean
  expiresAt: string | null
  createdAt: string
}

export function CouponClient({ data }: { data: Coupon[] }) {
  const router = useRouter()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const pg = usePagination(data, 20)
  const [code, setCode] = useState("")
  const [type, setType] = useState("PERCENTAGE")
  const [value, setValue] = useState("")
  const [minOrder, setMinOrder] = useState("")
  const [maxUses, setMaxUses] = useState("")
  const [expiresAt, setExpiresAt] = useState("")
  const [showOnHome, setShowOnHome] = useState(false)
  const [bogoEnabled, setBogoEnabled] = useState(false)
  const [buyQty, setBuyQty] = useState("2")
  const [getQty, setGetQty] = useState("1")

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          type: bogoEnabled ? "FLAT" : type,
          value: bogoEnabled ? 0 : parseFloat(value),
          minOrderAmount: minOrder ? parseFloat(minOrder) : null,
          maxUses: maxUses ? parseInt(maxUses) : null,
          expiresAt: expiresAt || null,
          showOnHome,
        }),
      })
      const couponData = await res.json()
      if (!res.ok) {
        toast.error(couponData.error || "Failed to create coupon")
        return
      }
      if (bogoEnabled && (couponData.coupon?.id || couponData.id)) {
        const rule = await apiAction("/api/admin/coupon-rules", { body: { couponId: couponData.id, ruleType: "BOGO", buyQty: parseInt(buyQty), getQty: parseInt(getQty) }, error: "The coupon was created, but the buy-and-get-free rule was not saved" })
        if (!rule.ok) { setIsDialogOpen(false); router.refresh(); return }
      }
      toast.success("Coupon created")
      setIsDialogOpen(false)
      setCode(""); setValue(""); setMinOrder(""); setMaxUses(""); setExpiresAt("")
      setBogoEnabled(false); setBuyQty("2"); setGetQty("1")
      router.refresh()
    } catch {
      toast.error("Error creating coupon")
    }
  }

  const handleToggleHome = async (id: string, current: boolean) => {
    const res = await fetch(`/api/admin/coupons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showOnHome: !current }),
    })
    if (res.ok) {
      toast.success(current ? "Removed from home banner" : "Will show on home banner")
      router.refresh()
    } else {
      toast.error("Failed to update coupon")
    }
  }

  const handleToggle = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/coupons/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentStatus }),
      })
      if (res.ok) {
        toast.success(`Coupon ${currentStatus ? "disabled" : "enabled"}`)
        router.refresh()
      } else {
        toast.error("Failed to update coupon")
      }
    } catch {
      toast.error("Error updating coupon")
    }
  }

  const handleDelete = async (id: string, code: string) => {
    if (!(await confirmDialog({ title: `Delete coupon ${code}?`, description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/coupons/${id}`, { method: "DELETE", success: "Coupon deleted", error: "Could not delete the coupon" })
    if (res.ok) router.refresh()
  }

  return (
    <div className="space-y-4">
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger render={<Button>Create Coupon</Button>} />
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Coupon</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-4">
            <div>
              <Field label="Code">
                <Input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. SUMMER50" />
              </Field>
            </div>
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <input type="checkbox" id="bogo" checked={bogoEnabled} onChange={e => setBogoEnabled(e.target.checked)} className="w-4 h-4" />
              <label htmlFor="bogo" className="text-sm font-medium text-foreground cursor-pointer">
                Buy some, get some free
              </label>
            </div>
            {bogoEnabled ? (
              <div className="grid gap-3 sm:grid-cols-2 p-3 bg-muted rounded-lg border">
                <div>
                  <Field label="Items to buy">
                    <Input type="number" min="1" value={buyQty} onChange={e => setBuyQty(e.target.value)} />
                  </Field>
                </div>
                <div>
                  <Field label="Items free">
                    <Input type="number" min="1" value={getQty} onChange={e => setGetQty(e.target.value)} />
                  </Field>
                </div>
                <p className="col-span-2 text-xs text-muted-foreground">The cheapest items in the cart become free.</p>
              </div>
            ) : (
              <>
                <div>
                  <label className="text-sm font-medium text-foreground">Type</label>
                  <Select value={type} onValueChange={(val) => setType(val || "PERCENTAGE")}>
                    <SelectTrigger aria-label="Type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                      <SelectItem value="FLAT">Flat Amount (৳)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Field label="Value">
                    <Input required type="number" min="0" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} />
                  </Field>
                </div>
              </>
            )}
            <div>
              <Field label="Smallest order ৳ (optional)">
                <Input type="number" min="0" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} />
              </Field>
            </div>
            <div>
              <Field label="Most uses (optional)">
                <Input type="number" min="1" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
              </Field>
            </div>
            <div>
              <Field label="Ends on (optional)">
                <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input type="checkbox" checked={showOnHome} onChange={(e) => setShowOnHome(e.target.checked)} />
              Show this code on the home page banner
            </label>
            <Button type="submit" className="w-full">Save coupon</Button>
          </form>
        </DialogContent>
      </Dialog>

      <div className="rounded-md border bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Value</TableHead>
              <TableHead>Min Order</TableHead>
              <TableHead>Uses</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">No coupons found.</TableCell>
              </TableRow>
            ) : (
              pg.pageItems.map((coupon) => (
                <TableRow key={coupon.id}>
                  <TableCell className="font-bold font-mono">{coupon.code}</TableCell>
                  <TableCell data-label="Type">{coupon.type === "PERCENTAGE" ? "Percent off" : coupon.value ? "Amount off" : "Buy and get free"}</TableCell>
                  <TableCell data-label="Value">{coupon.type === "PERCENTAGE" ? `${coupon.value}%` : coupon.value ? `৳${coupon.value}` : "—"}</TableCell>
                  <TableCell data-label="Min Order">{coupon.minOrderAmount ? `৳${coupon.minOrderAmount}` : "—"}</TableCell>
                  <TableCell data-label="Uses">{coupon.usedCount} / {coupon.maxUses || "∞"}</TableCell>
                  <TableCell data-label="Expires">{coupon.expiresAt ? format(new Date(coupon.expiresAt), "MMM d, yyyy") : "Never"}</TableCell>
                  <TableCell data-label="Status">
                    <StatusBadge status={coupon.isActive ? "ACTIVE" : "INACTIVE"} />
                    {coupon.showOnHome && <Badge variant="outline" className="ml-1">On banner</Badge>}
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="sm" onClick={() => handleToggleHome(coupon.id, coupon.showOnHome)}>
                      {coupon.showOnHome ? "Hide from banner" : "Show on banner"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleToggle(coupon.id, coupon.isActive)}>
                      {coupon.isActive ? "Disable" : "Enable"}
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => handleDelete(coupon.id, coupon.code)}>
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <Pager {...pg} onPage={pg.setPage} />
      </div>
    </div>
  )
}
