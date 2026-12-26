"use client"

import FraudWarning from "@/components/admin/FraudWarning"
import { confirmBooking, okToBook } from "@/lib/riskWarning"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { Button, buttonClass } from "@/components/admin/ui/Button"
import { controlClass } from "@/components/admin/ui/Field"
import { useState } from "react"
import { codAmountFor } from "@/lib/codAmount"
import { useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { toast } from "sonner"
import { StatusBadge, statusLabel } from "@/components/admin/ui/StatusBadge"
import { AdminCard } from "@/components/admin/ui/AdminCard"
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader"
import { Sections, showSection } from "@/components/admin/ui/Sections"
import {
  Printer,
  AlertTriangle,
  ShieldCheck,
  MessageCircle,
  Truck,
  CreditCard,
  Package,
  Clock,
  CheckCircle2,
  Phone,
  MapPin,
  Tag,
  FileText,
  ExternalLink,
  ChevronRight,
  ArrowRight,
  AlertCircle,
  Check,
  RotateCcw,
  XCircle,
  ShoppingBag,
  Zap,
  RefreshCw,
  Loader2,
  Sparkles,
} from "lucide-react"
import { cn } from "@/lib/utils"
import OrderManage from "@/components/admin/OrderManage"
import WhatsAppTemplates from "@/components/admin/WhatsAppTemplates"
import AfterDelivery from "@/components/admin/AfterDelivery"
import type { CustomerRisk } from "@/lib/customerRisk"

const ORDER_STEPS = [
  { key: "PENDING", label: "Pending", icon: Clock },
  { key: "CONFIRMED", label: "Confirmed", icon: CheckCircle2 },
  { key: "PROCESSING", label: "Processing", icon: Package },
  { key: "PACKED", label: "Packed", icon: Package },
  { key: "SHIPPED", label: "Shipped", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: Check },
]

const COURIER_LINKS: Record<string, (code: string) => string> = {
  PATHAO: (code) => `https://merchant.pathao.com/tracking?consignment_id=${code}`,
  STEADFAST: (code) => `https://steadfast.com.bd/t/${code}`,
  REDX: (code) => `https://redx.com.bd/track-order/?trackingId=${code}`,
  PAPERFLY: (code) => `https://paperfly.com.bd/tracking?order_id=${code}`,
}

export default function OrderDetailsClient({
  initialOrder,
  customerRisk,
  orderWarnings = [],
}: {
  initialOrder: any
  customerRisk?: CustomerRisk | null
  orderWarnings?: { level: "high" | "medium"; text: string }[]
}) {
  const router = useRouter()
  const [order, setOrder] = useState(initialOrder)
  const [loading, setLoading] = useState(false)
  const [pendingWaLink, setPendingWaLink] = useState<string | null>(null)
  const [codNote, setCodNote] = useState(order.codCallNote ?? "")
  const [tagsInput, setTagsInput] = useState(
    (order.tags ?? "").split(",").filter(Boolean).join(", ")
  )
  const [deliveryData, setDeliveryData] = useState({
    courier: order.delivery?.courier || "PATHAO",
    consignmentId: order.delivery?.consignmentId || "",
    trackingCode: order.delivery?.trackingCode || "",
  })

  const updateStatus = async (status: string) => {
    if (status === order.status) return
    const ok = await confirmDialog({
      title: `Change ${order.orderNumber} to "${statusLabel(status)}"?`,
      description: `It is "${statusLabel(order.status)}" now. The customer may get a message, and stock can change.`,
      confirmLabel: "Change status",
      tone: status === "CANCELLED" || status === "RETURNED" ? "danger" : "default",
    })
    if (!ok) return
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      if (res.ok) {
        const updated = await res.json()
        setOrder({ ...order, status: updated.status })
        if (updated.waLink) setPendingWaLink(updated.waLink)
        toast.success(`Order status updated to ${statusLabel(status)}`)
        router.refresh()
      } else {
        toast.error((await res.json().catch(() => ({}))).error || "Failed to update status")
      }
    } catch {
      toast.error("An error occurred while updating status")
    } finally {
      setLoading(false)
    }
  }

  const updatePaymentStatus = async (paymentStatus: string) => {
    if (paymentStatus === order.paymentStatus) return
    const ok = await confirmDialog({
      title: `Mark payment as "${statusLabel(paymentStatus)}"?`,
      description: `${order.orderNumber} is "${statusLabel(order.paymentStatus)}" now. This changes what counts as money received.`,
      confirmLabel: "Change payment",
    })
    if (!ok) return
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus }),
      })
      if (res.ok) {
        const updated = await res.json()
        setOrder({ ...order, paymentStatus: updated.paymentStatus })
        toast.success(`Payment status marked as ${statusLabel(paymentStatus)}`)
        router.refresh()
      } else {
        toast.error("Failed to update payment status")
      }
    } catch {
      toast.error("An error occurred")
    } finally {
      setLoading(false)
    }
  }

  const [autoDispatching, setAutoDispatching] = useState(false)
  const [syncingStatus, setSyncingStatus] = useState(false)

  const autoBookSteadfast = async () => {
    if (!(await confirmBooking("Steadfast", order, codAmountFor(order)))) return
    if (!(await okToBook([order.id]))) return
    setAutoDispatching(true)
    try {
      const res = await fetch("/api/courier/steadfast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setDeliveryData({
          courier: "STEADFAST",
          consignmentId: data.consignment.consignment_id,
          trackingCode: data.consignment.tracking_code,
        })
        if (order.status === "PENDING" || order.status === "CONFIRMED") {
          setOrder({ ...order, status: "PROCESSING" })
        }
        toast.success(`⚡ Booked with Steadfast! Consignment ID: #${data.consignment.consignment_id}`)
        router.refresh()
      } else {
        toast.error(data.error || "Failed to book parcel with Steadfast")
      }
    } catch {
      toast.error("Failed to connect to Steadfast API")
    } finally {
      setAutoDispatching(false)
    }
  }

  const syncSteadfastStatus = async () => {
    if (!deliveryData.consignmentId) {
      toast.error("No Consignment ID to sync")
      return
    }
    setSyncingStatus(true)
    try {
      const res = await fetch(`/api/courier/steadfast?consignmentId=${encodeURIComponent(deliveryData.consignmentId)}`)
      const data = await res.json()
      if (res.ok && data.status) {
        toast.success(`Steadfast Live Status: ${data.status.toUpperCase()} (${data.internalStatus})`)
        router.refresh()
      } else {
        toast.error(data.error || "Failed to sync status from Steadfast")
      }
    } catch {
      toast.error("Network error while syncing status")
    } finally {
      setSyncingStatus(false)
    }
  }

  // for a parcel made on the courier's own site: check it exists, then attach it and copy its status
  const linkExisting = async () => {
    setSyncingStatus(true)
    try {
      const courier = deliveryData.courier === "CARRYBEE" ? "CARRYBEE" : "STEADFAST"
      const res = await fetch("/api/admin/orders/link-parcel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: [{ order: order.id, courier, code: deliveryData.consignmentId || deliveryData.trackingCode }] }),
      })
      const data = await res.json()
      const result = data.results?.[0]
      if (!result?.ok) return void toast.error(result?.message || data.error || "Could not link the parcel")
      toast.success(result.message)
      window.location.reload()
    } catch {
      toast.error("Could not reach the server")
    } finally {
      setSyncingStatus(false)
    }
  }

  const carrybee = async (action: "book" | "sync") => {
    if (action === "book" && (!(await confirmBooking("Carrybee", order, codAmountFor(order))) || !(await okToBook([order.id])))) return
    setAutoDispatching(true)
    try {
      const res = action === "book"
        ? await fetch("/api/courier/carrybee", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: order.id }),
          })
        : await fetch(`/api/courier/carrybee?consignmentId=${encodeURIComponent(deliveryData.consignmentId)}`)
      const data = await res.json()
      if (!res.ok) return toast.error(data.error || "Carrybee request failed")
      if (action === "book") {
        setDeliveryData({ courier: "CARRYBEE", consignmentId: data.consignmentId, trackingCode: data.consignmentId })
        toast.success(`Booked with Carrybee: ${data.consignmentId}`)
      } else {
        toast.success(`Carrybee status: ${data.status}`)
      }
      router.refresh()
    } catch {
      toast.error("Could not reach Carrybee")
    } finally {
      setAutoDispatching(false)
    }
  }

  const saveDelivery = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/delivery`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(deliveryData),
      })
      if (res.ok) {
        toast.success("Delivery & courier information saved")
        router.refresh()
      } else {
        toast.error("Failed to save delivery info")
      }
    } catch {
      toast.error("An error occurred")
    } finally {
      setLoading(false)
    }
  }

  const phone = (order.shippingPhone || order.customerPhone || "").replace(/[^0-9]/g, "")
  const formattedPhone = phone.startsWith("88") ? phone : `88${phone}`
  const itemsSummary = (order.items || [])
    .map((i: any) => `${i.productName || i.title || "Item"} (${i.size || "Standard"}) x${i.quantity}`)
    .join(", ")

  const whatsappMsg = `Assalamu Alaikum ${order.shippingName || order.customerName || "there"}! 🐰\nThank you for shopping with Mini Bunny.\n\nWe received your Order #${order.orderNumber} (Total: ৳${Number(order.total).toLocaleString()}).\nItems: ${itemsSummary}\nAddress: ${order.shippingAddress || ""}\n\nPlease reply *YES* to confirm so we can pack and dispatch your baby essentials immediately!`

  const currentStepIndex = ORDER_STEPS.findIndex((s) => s.key === order.status)
  const isCancelled = order.status === "CANCELLED"
  const isReturned = order.status === "RETURNED"

  return (
    <div className="space-y-6">
      {/* Header with Breadcrumbs & Action Toolbar */}
      <AdminPageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed on ${new Date(order.createdAt).toLocaleDateString("en-US", {
          timeZone: "Asia/Dhaka",
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}`}
        backHref="/admin/orders"
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Orders", href: "/admin/orders" },
          { label: order.orderNumber },
        ]}
        badge={<StatusBadge status={order.status} size="md" />}
        actions={
          <>
            <OrderManage order={order} />

            {order.orderType !== "EXCHANGE" && (order.status === "DELIVERED" || (order.status === "PARTIALLY_DELIVERED" && order.partialItemsConfirmed)) && (
              <button type="button" className={buttonClass("primary", "sm")} onClick={() => { showSection("after"); const q = new URLSearchParams(window.location.search); q.set("exchange", "1"); window.history.replaceState(null, "", `?${q}`) }}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Exchange</span>
              </button>
            )}

            {phone && (
              <a
                href={`https://wa.me/${formattedPhone}?text=${encodeURIComponent(whatsappMsg)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass("success", "sm")}
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp to confirm COD</span>
              </a>
            )}

            <a href={`/order/${order.id}/invoice`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
              <Printer className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Invoice</span>
            </a>

            <a href={`/print/orders/${order.id}/packing-slip`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
              <Printer className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Packing slip</span>
            </a>
          </>
        }
      />

      {/* WhatsApp manual link fallback if configured */}
      {pendingWaLink && (
        <div className="flex items-center justify-between gap-3 p-4 bg-success-soft border border-success-line rounded-2xl text-xs font-semibold text-success shadow-xs">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-success shrink-0" />
            <span>Customer WhatsApp message ready to be dispatched</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={pendingWaLink}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-success text-white rounded-xl text-xs font-bold hover:bg-success transition-colors"
            >
              Open Chat
            </a>
            <button
              onClick={() => setPendingWaLink(null)}
              className="px-2 py-1 text-success hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Visual Order Stepper Timeline */}
      <AdminCard noPadding className="p-5 sm:p-6 bg-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Order progress
          </h3>
          {isCancelled && (
            <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft border border-danger-line px-2.5 py-0.5 text-xs font-bold text-danger">
              <XCircle className="w-3.5 h-3.5" /> Order Cancelled
            </span>
          )}
          {isReturned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft border border-warning-line px-2.5 py-0.5 text-xs font-bold text-warning">
              <RotateCcw className="w-3.5 h-3.5" /> Order Returned
            </span>
          )}
        </div>

        {!isCancelled && !isReturned ? (
          <div className="relative">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {ORDER_STEPS.map((step, idx) => {
                const isPassed = currentStepIndex >= idx
                const isCurrent = currentStepIndex === idx
                const Icon = step.icon

                return (
                  <button
                    key={step.key}
                    onClick={() => updateStatus(step.key)}
                    disabled={loading}
                    className={cn(
                      "flex flex-col items-center p-3 rounded-2xl border text-center transition-all duration-200 group relative",
                      isCurrent
                        ? "bg-secondary border-primary ring-2 ring-primary shadow-xs"
                        : isPassed
                        ? "bg-muted/60 border-border hover:border-border"
                        : "bg-card border-border opacity-60 hover:opacity-100 hover:border-border"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-xl mb-2 transition-transform duration-200 group-hover:scale-105",
                        isCurrent
                          ? "bg-primary text-white shadow-md "
                          : isPassed
                          ? "bg-success text-white"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <span
                      className={cn(
                        "text-xs font-bold truncate max-w-full",
                        isCurrent
                          ? "text-primary"
                          : isPassed
                          ? "text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {step.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-muted border border-border text-xs text-muted-foreground flex items-center justify-between">
            <span>
              This order has been marked as <strong>{statusLabel(order.status)}</strong>. You can reopen it if needed.
            </span>
            <button
              onClick={() => updateStatus("PENDING")}
              disabled={loading}
              className="px-3 py-1.5 bg-card border border-border rounded-xl font-semibold hover:bg-muted transition-colors"
            >
              Reopen as Pending
            </button>
          </div>
        )}
      </AdminCard>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Items & Courier Dispatch */}
        <div className="lg:col-span-2 min-w-0">
          <Sections layout="tabs" label="Order sections" sections={[
            { id: "items", label: "Items", icon: ShoppingBag, content: (
          <AdminCard
            title={`Ordered Items (${(order.items || []).length})`}
            description="What the customer ordered"
            noPadding
          >
            <div className="divide-y divide-border">
              {(order.items || []).map((item: any) => {
                const itemImg =
                  item.product?.images?.[0]?.url ||
                  item.product?.images?.[0] ||
                  item.image ||
                  null

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 p-4 sm:p-5 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
                        {itemImg ? (
                          <Image
                            src={itemImg}
                            alt={item.productName || item.title || "Product"}
                            fill
                            className="object-cover"
                            sizes="56px"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <ShoppingBag className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-heading text-sm font-bold text-foreground truncate">
                          {item.productName || item.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          {item.size && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-secondary text-primary border border-border">
                              Size: {item.size}
                            </span>
                          )}
                          {item.color && (
                            <span className="text-xs text-muted-foreground">
                              Color: {item.color}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs text-muted-foreground">
                        ৳{Number(item.price).toLocaleString()} × {item.quantity}
                      </p>
                      <p className="font-heading text-sm font-bold text-foreground mt-0.5">
                        ৳{(Number(item.price) * item.quantity).toLocaleString()}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Financial Summary */}
            <div className="p-5 sm:p-6 border-t border-border bg-muted/50 space-y-2.5 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-foreground">
                  ৳{Number(order.subtotal || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Delivery / Shipping Fee</span>
                <span className="font-semibold text-foreground">
                  +৳{Number(order.shippingCharge || 0).toLocaleString()}
                </span>
              </div>
              {Number(order.discount || 0) > 0 && (
                <div className="flex justify-between text-success font-semibold">
                  <span>Coupon & Promo Discount</span>
                  <span>-৳{Number(order.discount).toLocaleString()}</span>
                </div>
              )}
              {Number(order.storeCreditUsed || 0) > 0 && (
                <div className="flex justify-between text-primary font-semibold">
                  <span>Store Credit / Wallet</span>
                  <span>-৳{Number(order.storeCreditUsed).toLocaleString()}</span>
                </div>
              )}

              <div className="pt-3 border-t border-border flex justify-between items-baseline font-heading text-base font-bold text-foreground">
                <span>Grand Total</span>
                <span className="text-lg text-primary">
                  ৳{Number(order.total || 0).toLocaleString()}
                </span>
              </div>

              {Number(order.depositAmount) > 0 && (
                <div
                  className={cn(
                    "flex justify-between p-3 rounded-xl border text-xs font-semibold mt-2",
                    order.depositPaid
                      ? "bg-success-soft border-success-line text-success"
                      : "bg-warning-soft border-warning-line text-warning"
                  )}
                >
                  <span>
                    {order.depositPaid
                      ? "Advance Deposit Paid (bKash/Nagad)"
                      : "Advance Deposit Pending"}
                  </span>
                  <span>৳{Number(order.depositAmount).toLocaleString()}</span>
                </div>
              )}

              {order.depositPaid && (
                <div className="flex justify-between text-xs font-bold text-foreground pt-1">
                  <span>Net Cash Due on Delivery</span>
                  <span>
                    ৳{(Number(order.total) - Number(order.depositAmount)).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </AdminCard>

            ) },
            { id: "courier", label: "Courier", icon: Truck, content: (
          <AdminCard
            title="Courier"
            description="Choose a courier, book the parcel and keep its tracking code"
          >
            {/* Courier Selection */}
            <div className="mb-4">
              <label htmlFor="od-courier" className="text-xs font-bold text-foreground uppercase tracking-wider block mb-1.5">
                Courier
              </label>
              <select
                id="od-courier"
                value={deliveryData.courier}
                onChange={(e) =>
                  setDeliveryData({ ...deliveryData, courier: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-border bg-muted/70 px-3 text-xs font-semibold text-foreground focus:bg-card   transition-all"
              >
                <option value="STEADFAST">Steadfast Courier (book from here)</option>
                <option value="CARRYBEE">Carrybee Courier</option>
                <option value="PATHAO">Pathao Courier</option>
                <option value="REDX">RedX Logistics</option>
                <option value="PAPERFLY">Paperfly</option>
                <option value="SELF">Own delivery</option>
              </select>
            </div>

            {/* Steadfast Automated Dispatch / Active Status Widget */}
            {deliveryData.courier === "STEADFAST" && (
              <div className="mb-5">
                {deliveryData.consignmentId ? (
                  <div className="p-4 rounded-2xl bg-success-soft border border-success-line shadow-2xs space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-xl bg-success-soft text-success flex items-center justify-center">
                          <CheckCircle2 className="w-4 h-4 text-success" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-success">Booked with Steadfast</p>
                          <p className="text-[11px] text-success font-mono">Consignment ID: #{deliveryData.consignmentId}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={syncSteadfastStatus}
                          disabled={syncingStatus}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-card border border-success-line text-xs font-semibold text-success hover:bg-success-soft transition-colors shadow-2xs disabled:opacity-50"
                        >
                          <RefreshCw className={cn("w-3.5 h-3.5", syncingStatus && "animate-spin text-success")} />
                          <span>{syncingStatus ? "Checking…" : "Check live status"}</span>
                        </button>
                        {deliveryData.trackingCode && (
                          <a
                            href={COURIER_LINKS.STEADFAST(deliveryData.trackingCode)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-success text-xs font-semibold text-white hover:bg-success transition-colors shadow-2xs"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Steadfast Tracking</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-secondary border border-border shadow-2xs space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Zap className="w-4 h-4 fill-current text-warning" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-primary">
                          Book with Steadfast
                        </p>
                        <p className="text-[11px] text-primary leading-relaxed">
                          Sends the name ({order.shippingName || "Customer"}), phone ({order.shippingPhone || "N/A"}), address & COD amount (৳{codAmountFor(order).toLocaleString()}) to Steadfast. You will be asked to confirm first.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={autoBookSteadfast}
                      disabled={autoDispatching || loading}
                      className="w-full h-10 rounded-xl bg-primary text-white text-xs font-bold shadow-md  hover:scale-[1.005] active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
                    >
                      {autoDispatching ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Booking…</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4 fill-current text-warning" />
                          <span>Book with Steadfast</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {deliveryData.courier === "CARRYBEE" && (
              <div className="mb-5 rounded-2xl border border-border bg-muted p-4 space-y-2">
                <p className="text-[11px] text-muted-foreground">
                  {deliveryData.consignmentId
                    ? `Carrybee consignment ${deliveryData.consignmentId}`
                    : `Sends ${order.shippingName || "the customer"}, phone, address and COD ৳${codAmountFor(order).toLocaleString()} to Carrybee.`}
                </p>
                <button
                  type="button"
                  onClick={() => carrybee(deliveryData.consignmentId ? "sync" : "book")}
                  disabled={autoDispatching || loading}
                  className="w-full h-10 rounded-xl bg-primary text-white text-xs font-bold disabled:opacity-50"
                >
                  {autoDispatching ? "Please wait…" : deliveryData.consignmentId ? "Check live status" : "Book with Carrybee"}
                </button>
              </div>
            )}

            {!order.delivery?.consignmentId && (
              <div className="mb-3 space-y-2">
                <p className="text-[11px] text-muted-foreground">Already booked on the {deliveryData.courier === "CARRYBEE" ? "Carrybee" : "Steadfast"} site? Type its ID below, then check it. For Steadfast you can leave it empty if the invoice there is this order number.</p>
                <button type="button" onClick={linkExisting} disabled={syncingStatus} className="w-full h-10 rounded-xl border border-border text-xs font-bold hover:border-primary disabled:opacity-50">
                  {syncingStatus ? "Checking…" : "Check with courier and link"}
                </button>
              </div>
            )}

            {/* Manual Consignment & Tracking Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
              <div className="space-y-1.5">
                <label htmlFor="od-consignment" className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Consignment ID
                </label>
                <input
                  id="od-consignment"
                  type="text"
                  placeholder="e.g. PTH-9823429 or 123456"
                  value={deliveryData.consignmentId}
                  onChange={(e) =>
                    setDeliveryData({
                      ...deliveryData,
                      consignmentId: e.target.value,
                    })
                  }
                  className="h-9 w-full rounded-xl border border-border bg-muted/70 px-3 text-xs font-mono text-foreground focus:bg-card   transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="od-tracking" className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Tracking Code / URL
                </label>
                <div className="flex gap-2">
                  <input
                    id="od-tracking"
                    type="text"
                    placeholder="Enter carrier tracking code"
                    value={deliveryData.trackingCode}
                    onChange={(e) =>
                      setDeliveryData({
                        ...deliveryData,
                        trackingCode: e.target.value,
                      })
                    }
                    className="h-9 flex-1 rounded-xl border border-border bg-muted/70 px-3 text-xs font-mono text-foreground focus:bg-card   transition-all"
                  />
                  {deliveryData.trackingCode &&
                    COURIER_LINKS[deliveryData.courier] && (
                      <a
                        href={COURIER_LINKS[deliveryData.courier](
                          deliveryData.trackingCode
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Track</span>
                      </a>
                    )}
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-border flex justify-between items-center">
              <span className="text-[11px] text-muted-foreground">
                {deliveryData.courier === "STEADFAST" ? "Status updates arrive automatically" : "Manual courier assignment"}
              </span>
              <button
                onClick={saveDelivery}
                disabled={loading}
                className="h-9 px-5 rounded-xl bg-primary text-xs font-semibold text-white hover:bg-primary transition-colors shadow-2xs disabled:opacity-50"
              >
                {loading ? "Saving..." : "Save delivery details"}
              </button>
            </div>
          </AdminCard>
            ) },
            { id: "messages", label: "Messages", icon: MessageCircle, content: <><WhatsAppTemplates order={order} /><p className="hidden rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground only:block">No message templates for this order.</p></> },
            { id: "after", label: "After delivery", icon: RotateCcw, content: <><AfterDelivery order={order} /><p className="hidden rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground only:block">Returns and exchanges show here once there is something to do.</p></> },
            { id: "history", label: "History", icon: Clock, content: (
          <AdminCard title="Activity Timeline">
            <div className="space-y-3 text-xs">
              {(order.statusLogs || []).length === 0 ? (
                <p className="text-muted-foreground py-4 text-center">
                  No activity logged yet.
                </p>
              ) : (
                (order.statusLogs || []).map((log: any, i: number) => (
                  <div
                    key={log.id || i}
                    className="flex items-start gap-2.5 pb-2.5 border-b border-border last:border-0 last:pb-0"
                  >
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-secondary text-primary shrink-0 mt-0.5">
                      <Clock className="w-3 h-3" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-foreground">
                          {statusLabel(log.status)}
                        </span>
                        <time className="text-[11px] text-muted-foreground">
                          {new Date(log.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      </div>
                      {log.note && (
                        <p className="text-muted-foreground text-[11px] mt-0.5">
                          {log.note}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </AdminCard>
            ) },
          ]} />
        </div>

        {/* Right 1 Column: Customer Risk, Payment, Notes, Tags & Timeline */}
        <div className="space-y-6">
          {/* Customer & Delivery Address Card */}
          <AdminCard
            title="Customer"
            description="Contact and delivery address"
          >
            <div className="space-y-3.5 text-xs text-foreground">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div>
                  <p className="font-heading text-sm font-bold text-foreground">
                    {order.shippingName || "Guest"}
                  </p>
                  <p className="text-muted-foreground mt-0.5">
                    {order.user?.email || order.guestEmail || "No email provided"}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary font-extrabold text-xs">
                  {order.shippingName?.[0] || "?"}
                </div>
              </div>

              {order.shippingPhone && <FraudWarning orderId={order.id} phone={order.shippingPhone} />}

              {/* Phone & WhatsApp */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  <span className="font-mono font-bold text-foreground">
                    {order.shippingPhone || "—"}
                  </span>
                </div>
                {phone && (
                  <a
                    href={`https://wa.me/${formattedPhone}?text=${encodeURIComponent(
                      `Hi ${order.shippingName}, Mini Bunny regarding order #${order.orderNumber}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-success hover:text-success"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>

              {/* Address */}
              <div className="flex items-start gap-2 pt-2 border-t border-border">
                <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">{order.shippingAddress}</p>
                  <p className="text-muted-foreground mt-0.5">
                    {[order.shippingArea, order.shippingDistrict, order.shippingDivision]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              </div>

              {/* Fake-order warnings */}
              {orderWarnings.length > 0 && (
                <div className="p-3.5 rounded-2xl border border-warning-line bg-warning-soft text-warning text-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-bold">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    <span>Check before shipping</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] leading-relaxed">
                    {orderWarnings.map((w, i) => (
                      <li key={i} className={w.level === "high" ? "font-semibold text-danger" : ""}>{w.text}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Customer Delivery Risk Badge */}
              {customerRisk && customerRisk.riskLevel !== "NEW" && (
                <div
                  className={cn(
                    "p-3.5 rounded-2xl border text-xs space-y-1.5",
                    customerRisk.riskLevel === "HIGH" &&
                      "bg-danger-soft border-danger-line text-danger",
                    customerRisk.riskLevel === "MEDIUM" &&
                      "bg-warning-soft border-warning-line text-warning",
                    customerRisk.riskLevel === "LOW" &&
                      "bg-success-soft border-success-line text-success"
                  )}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {customerRisk.riskLevel === "HIGH" ? (
                      <AlertTriangle className="h-4 w-4 text-danger" />
                    ) : (
                      <ShieldCheck className="h-4 w-4 text-success" />
                    )}
                    <span>{statusLabel(customerRisk.riskLevel)} risk customer</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {customerRisk.delivered} delivered / {customerRisk.returnedOrCancelled}{" "}
                    returned or cancelled (
                    {Math.round((customerRisk.successRate ?? 0) * 100)}% delivery
                    success rate across {customerRisk.totalOrders} past orders)
                  </p>
                </div>
              )}
            </div>
          </AdminCard>

          {/* Payment & Verification Card */}
          <AdminCard
            title="Payment"
            description="Check proof of payment and record what was received"
          >
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted border border-border">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Method
                  </span>
                  <p className="font-heading text-sm font-bold text-foreground mt-0.5">
                    {({ BKASH: "bKash", NAGAD: "Nagad", COD: "Cash on delivery" } as Record<string, string>)[order.paymentMethod] || statusLabel(order.paymentMethod)}
                  </p>
                </div>
                <StatusBadge status={order.paymentStatus} size="sm" />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="od-payment" className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Payment status
                </label>
                <select
                  id="od-payment"
                  value={order.paymentStatus}
                  onChange={(e) => updatePaymentStatus(e.target.value)}
                  disabled={loading}
                  className="h-9 w-full rounded-xl border border-border bg-muted/70 px-3 text-xs font-semibold text-foreground focus:bg-card   transition-all"
                >
                  <option value="UNPAID">Unpaid</option>
                  <option value="PENDING_VERIFICATION">Check payment</option>
                  <option value="PARTIAL">Part paid (advance only)</option>
                  <option value="PAID">Paid</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
              </div>

              {/* Payment Evidence / Screenshot */}
              {order.payment &&
                (order.payment.transactionId || order.payment.screenshotUrl) && (
                  <div className="p-3 rounded-xl bg-muted border border-border space-y-2">
                    {order.payment.transactionId && (
                      <p className="font-mono text-xs font-bold text-foreground">
                        Trx ID: {order.payment.transactionId}
                      </p>
                    )}
                    {order.payment.screenshotUrl && (
                      <a
                        href={order.payment.screenshotUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-lg overflow-hidden border border-border hover:opacity-90"
                      >
                        <img
                          src={order.payment.screenshotUrl}
                          alt="Payment receipt screenshot"
                          className="w-full max-h-36 object-contain"
                        />
                      </a>
                    )}
                    {order.paymentStatus === "PENDING_VERIFICATION" && (
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => updatePaymentStatus("PAID")}
                          disabled={loading}
                          className="flex-1 h-8 rounded-xl bg-success font-bold text-white hover:bg-success transition-colors"
                        >
                          Confirm Paid
                        </button>
                        <button
                          onClick={() => updatePaymentStatus("UNPAID")}
                          disabled={loading}
                          className="flex-1 h-8 rounded-xl bg-danger-soft text-danger font-bold hover:bg-danger-soft transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                )}
            </div>
          </AdminCard>

          {/* COD Call Notes & Tags */}
          <AdminCard title="Internal Notes & Tags">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="od-note" className="text-xs font-bold text-foreground uppercase tracking-wider">
                  COD Confirmation Call Notes
                </label>
                <textarea
                  id="od-note"
                  value={codNote}
                  onChange={(e) => setCodNote(e.target.value)}
                  placeholder="e.g. Customer asked for afternoon delivery…"
                  rows={3}
                  className="w-full rounded-xl border border-border bg-muted/70 p-3 text-xs text-foreground placeholder:text-muted-foreground focus:bg-card   transition-all resize-none"
                />
                <button
                  onClick={() => apiAction(`/api/admin/orders/${order.id}/note`, { method: "PATCH", body: { codCallNote: codNote }, success: "Call note saved", error: "Could not save the note" })}
                  className="inline-flex items-center gap-1 h-7.5 px-3 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                >
                  Save Note
                </button>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-border">
                <label htmlFor="od-tags" className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Order Tags
                </label>
                <div className="flex gap-2">
                  <input
                    id="od-tags"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="vip, gift, urgent (comma-separated)"
                    className="h-8.5 flex-1 rounded-xl border border-border bg-muted/70 px-3 text-xs text-foreground placeholder:text-muted-foreground focus:bg-card   transition-all"
                  />
                  <button
                    onClick={async () => {
                      const tags = tagsInput
                        .split(",")
                        .map((t: string) => t.trim())
                        .filter(Boolean)
                      await apiAction(`/api/admin/orders/${order.id}/tags`, { method: "PATCH", body: { tags }, success: "Tags saved", error: "Could not save the tags" })
                    }}
                    className="h-8.5 px-3 rounded-xl bg-primary text-xs font-semibold text-white hover:bg-primary transition-colors shrink-0"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </AdminCard>

        </div>
      </div>
    </div>
  )
}
