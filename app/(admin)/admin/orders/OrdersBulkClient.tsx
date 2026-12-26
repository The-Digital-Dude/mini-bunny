"use client"

import { okToBook } from "@/lib/riskWarning"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { codAmountFor } from "@/lib/codAmount"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { StatusBadge, statusLabel } from "@/components/admin/ui/StatusBadge"
import { EmptyState } from "@/components/admin/ui/EmptyState"
import { Eye, Printer, AlertTriangle, CheckSquare, Square, ShoppingCart, Sparkles, PanelRightOpen, RotateCcw } from "lucide-react"
import Link from "next/link"
import OrderPeek from "@/components/admin/OrderPeek"
import FraudCheckButton from "@/components/admin/FraudCheckButton"
import { cn } from "@/lib/utils"
import { CHANNEL_COLOR, CHANNEL_LABEL } from "@/lib/channels"

type Order = {
  id: string
  orderNumber: string
  channel?: string
  orderType?: string
  amountPaid?: number | string
  shippingName: string
  shippingPhone?: string
  createdAt: string
  total: number
  paymentMethod: string
  paymentStatus: string
  status: string
  user?: { name: string; email?: string } | null
  items?: { id: string; productName: string; size: string | null; color: string | null; quantity: number; product?: { images: { url: string }[] } | null }[]
}

type RiskInfo = { riskLevel: string; successRate: number }

export default function OrdersBulkClient({
  orders,
  riskByPhone,
  duplicates,
}: {
  orders: Order[]
  riskByPhone: Record<string, RiskInfo>
  duplicates: Record<string, string>
}) {
  const [peek, setPeek] = useState<string | null>(null)
  const router = useRouter()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkStatus, setBulkStatus] = useState("")
  const [loading, setLoading] = useState(false)

  const allSelected = orders.length > 0 && selected.size === orders.length
  const someSelected = selected.size > 0

  function toggleAll() {
    if (allSelected) setSelected(new Set())
    else setSelected(new Set(orders.map((o) => o.id)))
  }

  function toggle(id: string) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  async function applyBulk() {
    if (!bulkStatus || selected.size === 0) return
    const ok = await confirmDialog({
      title: `Mark ${selected.size} order(s) as "${statusLabel(bulkStatus)}"?`,
      description: "Customers may get a message, and stock can change.",
      confirmLabel: "Change status",
      tone: bulkStatus === "CANCELLED" ? "danger" : "default",
    })
    if (!ok) return
    setLoading(true)
    try {
      const res = await fetch("/api/admin/orders/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: Array.from(selected),
          action: "UPDATE_STATUS",
          status: bulkStatus,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      toast.success(
        `${data.updated} order${data.updated !== 1 ? "s" : ""} updated to ${statusLabel(bulkStatus)}`
      )
      setSelected(new Set())
      setBulkStatus("")
      router.refresh()
    } catch (e: any) {
      toast.error(e.message || "Failed to update orders")
    } finally {
      setLoading(false)
    }
  }

  const [courier, setCourier] = useState("")

  // one booking at a time, so one bad address does not stop the rest
  async function bookSelected() {
    const name = courier === "carrybee" ? "Carrybee" : "Steadfast"
    const ids = Array.from(selected)
    if (!courier || !ids.length) return
    const ok = await confirmDialog({
      title: `Book ${ids.length} real parcel(s) with ${name}?`,
      description: (
        <ul className="max-h-60 space-y-2 overflow-y-auto">
          {orders.filter((o: any) => selected.has(o.id)).map((o: any) => (
            <li key={o.id}>
              <b className="text-foreground">{o.orderNumber}</b> · {o.shippingName} · COD ৳{codAmountFor(o).toLocaleString()}
              <br />
              {[o.shippingAddress, o.shippingArea, o.shippingDistrict].filter(Boolean).join(", ")}
            </li>
          ))}
        </ul>
      ),
      confirmLabel: "Book parcels",
    })
    if (!ok) return
    if (!(await okToBook(ids))) return
    setLoading(true)
    const failed: string[] = []
    for (const id of ids) {
      const number = orders.find((o) => o.id === id)?.orderNumber || id
      try {
        const res = await fetch(`/api/courier/${courier}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: id }),
        })
        if (!res.ok) failed.push(`${number}: ${(await res.json()).error || res.status}`)
      } catch {
        failed.push(`${number}: no connection`)
      }
    }
    if (ids.length > failed.length) toast.success(`${ids.length - failed.length} booked with ${name}`)
    if (failed.length) toast.error(`${failed.length} not booked. ${failed.slice(0, 3).join(" | ")}`, { duration: 15000 })
    setSelected(new Set())
    setLoading(false)
    router.refresh()
  }

  function printInvoices() {
    window.open(`/print/orders/bulk-invoice?ids=${encodeURIComponent(Array.from(selected).join(","))}`, "_blank")
  }

  function printSelected() {
    const ids = Array.from(selected).join(",")
    window.open(
      `/print/orders/bulk-packing-slip?ids=${encodeURIComponent(ids)}`,
      "_blank"
    )
  }

  return (
    <div>
      {/* Bulk action bar */}
      {someSelected && (
        <div className="flex items-center gap-3 px-5 py-3 bg-secondary border-b border-border animate-in fade-in duration-150">
          <span className="text-xs font-bold text-primary min-w-[100px]">
            {selected.size} order{selected.size > 1 ? "s" : ""} selected
          </span>
          <select
            value={bulkStatus}
            aria-label="Bulk action"
            onChange={(e) => setBulkStatus(e.target.value)}
            className="h-10 rounded-xl border border-border bg-card px-2.5 text-xs font-semibold text-foreground "
          >
            <option value="">Select bulk action…</option>
            <option value="CONFIRMED">Mark Confirmed</option>
            <option value="PROCESSING">Mark Processing</option>
            <option value="PACKED">Mark Packed</option>
            <option value="SHIPPED">Mark Shipped</option>
            <option value="DELIVERED">Mark Delivered</option>
            <option value="CANCELLED">Mark Cancelled</option>
          </select>
          <button
            onClick={applyBulk}
            disabled={!bulkStatus || loading}
            className="h-10 px-3.5 rounded-xl bg-primary text-xs font-bold text-white hover:bg-primary disabled:opacity-50 transition-colors shadow-2xs"
          >
            {loading ? "Updating…" : "Apply"}
          </button>
          <select
            value={courier}
            onChange={(e) => setCourier(e.target.value)}
            aria-label="Courier"
            className="h-10 rounded-xl border border-border bg-card px-2.5 text-xs font-semibold text-foreground"
          >
            <option value="">Choose courier…</option>
            <option value="steadfast">Steadfast</option>
            <option value="carrybee">Carrybee</option>
          </select>
          <button
            onClick={bookSelected}
            disabled={!courier || loading}
            className="h-10 px-3.5 rounded-xl bg-primary text-xs font-bold text-white disabled:opacity-50"
          >
            {loading ? "Working…" : "Book parcels"}
          </button>
          <button
            onClick={printSelected}
            className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-secondary transition-colors"
          >
            <Printer className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Packing Slips</span>
          </button>
          <button
            onClick={printInvoices}
            className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-secondary transition-colors"
          >
            <Printer className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Invoices</span>
          </button>
          <button
            onClick={() => setSelected(new Set())}
            className="ml-auto text-xs font-semibold text-primary hover:text-primary"
          >
            Deselect
          </button>
        </div>
      )}

      {/* Modern Orders Table */}
      <div className="overflow-x-auto">
        <table className="admin-table-cards w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/75 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <th className="py-3.5 pl-4 pr-2 w-10">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="rounded border-border text-primary  h-4 w-4 cursor-pointer"
                  aria-label="Select all"
                />
              </th>
              <th className="py-3.5 px-3">Order</th>
              <th className="py-3.5 px-3">Customer</th>
              <th className="py-3.5 px-3">Items</th>
              <th className="py-3.5 px-3">Total</th>
              <th className="py-3.5 px-3">Payment</th>
              <th className="py-3.5 px-3">Status</th>
              <th className="py-3.5 px-3">Risk</th>
              <th className="py-3.5 pr-4 pl-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card text-xs text-foreground">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-0">
                  <EmptyState
                    icon={ShoppingCart}
                    title="No orders found"
                    description="No customer orders matched the given search or filter criteria."
                    className="border-0 rounded-none py-12"
                  />
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const isSelected = selected.has(order.id)
                const phone = (order as any).shippingPhone || ""
                const risk = riskByPhone[phone]

                return (
                  <tr
                    key={order.id}
                    className={cn(
                      "transition-colors duration-150 hover:bg-muted/80 group",
                      isSelected && "bg-secondary"
                    )}
                  >
                    <td className="py-3.5 pl-4 pr-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggle(order.id)}
                        aria-label={`Select ${order.orderNumber}`}
                        className="rounded border-border text-primary  h-4 w-4 cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-foreground">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-mono hover:text-primary transition-colors"
                      >
                        {order.orderNumber}
                      </Link>
                      {duplicates[order.id] && (
                        <span className="ml-2 rounded-full bg-warning-soft text-warning border border-warning-line px-2 py-0.5 text-[11px] font-semibold" title={`Same item and phone as ${duplicates[order.id]}`}>Duplicate?</span>
                      )}
                      {order.channel && order.channel !== "WEBSITE" && (
                        <span className={cn("ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold", CHANNEL_COLOR[order.channel] || CHANNEL_COLOR.OTHER)}>{CHANNEL_LABEL[order.channel] || order.channel}</span>
                      )}
                      <p className="mt-0.5 whitespace-nowrap text-[11px] font-normal text-muted-foreground">
                        {new Date(order.createdAt).toLocaleDateString("en-US", {
                          timeZone: "Asia/Dhaka",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </td>
                    <td data-label="Customer" className="py-3.5 px-3">
                      <div className="ml-auto md:ml-0 font-semibold text-foreground truncate max-w-[180px]">
                        {order.user?.name || order.shippingName || "Guest"}
                      </div>
                      {phone && (
                        <div className="text-[11px] text-muted-foreground truncate">
                          {phone}
                        </div>
                      )}
                    </td>
                    <td data-label="Items" className="py-3.5 px-3">
                      <ul className="ml-auto md:ml-0 min-w-0 max-w-[260px] space-y-1.5">
                        {(order.items || []).slice(0, 3).map((item) => (
                          <li key={item.id} className="flex items-center gap-2 text-left">
                            <img
                              src={item.product?.images[0]?.url || "/placeholder.jpg"}
                              alt=""
                              loading="lazy"
                              className="h-10 w-10 shrink-0 rounded-lg bg-muted object-cover"
                            />
                            <div className="min-w-0">
                              <p className="line-clamp-1 font-medium" title={item.productName}>{item.productName}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {[item.size, item.color].filter((x) => x && x !== "Default" && x !== "One Size").join(" / ")} × {item.quantity}
                              </p>
                            </div>
                          </li>
                        ))}
                        {(order.items?.length || 0) > 3 && (
                          <li className="text-[11px] font-semibold text-muted-foreground">+{order.items!.length - 3} more</li>
                        )}
                      </ul>
                    </td>
                    <td data-label="Total" className="py-3.5 px-3 font-heading font-bold text-foreground whitespace-nowrap">
                      ৳{Number(order.total).toLocaleString()}
                    </td>
                    <td data-label="Payment" className="py-3.5 px-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-foreground">
                          {({ BKASH: "bKash", NAGAD: "Nagad", COD: "Cash on delivery" } as Record<string, string>)[order.paymentMethod] || statusLabel(order.paymentMethod)}
                        </span>
                        <StatusBadge
                          status={order.paymentStatus}
                          size="sm"
                          dot={false}
                          className="w-fit"
                        />
                      </div>
                    </td>
                    <td data-label="Status" className="py-3.5 px-3">
                      <StatusBadge status={order.status} size="sm" />
                    </td>
                    <td data-label="Risk" className="py-3.5 px-3">
                      <FraudCheckButton phone={phone} name={order.shippingName || order.user?.name} level={risk?.riskLevel} />
                    </td>
                    <td className="py-3.5 pr-4 pl-3 text-right">
                      {order.status === "DELIVERED" && order.orderType !== "EXCHANGE" && (
                        <Link
                          href={`/admin/orders/${order.id}?section=after&exchange=1`}
                          className="mr-1.5 inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-primary hover:bg-secondary"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Exchange
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setPeek(order.id)}
                        className="mr-1.5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:border-border hover:text-primary"
                        title="Quick look"
                        aria-label={`Quick look at ${order.orderNumber}`}
                      >
                        <PanelRightOpen className="h-4 w-4" />
                      </button>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:border-border hover:text-primary hover:bg-secondary transition-all shadow-2xs"
                        title="View details"
                        aria-label={`Open ${order.orderNumber}`}
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      {peek && <OrderPeek orderId={peek} onClose={() => setPeek(null)} />}
    </div>
  )
}
