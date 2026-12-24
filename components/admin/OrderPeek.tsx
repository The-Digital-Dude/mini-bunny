"use client"

import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ArrowRight, MapPin, MessageCircle, Phone, Printer, X } from "lucide-react"
import { StatusBadge, statusLabel } from "@/components/admin/ui/StatusBadge"
import WhatsAppTemplates from "@/components/admin/WhatsAppTemplates"
import FraudCheckButton from "@/components/admin/FraudCheckButton"
import ThemeOverlay from "@/components/admin/ThemeOverlay"
import { highRiskOrders } from "@/lib/riskWarning"

const card = "rounded-2xl border border-border bg-card p-4"
const heading = "mb-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
const round = "flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-card text-xs font-semibold hover:bg-muted"
const PAY: Record<string, string> = { BKASH: "bKash", NAGAD: "Nagad", COD: "Cash on delivery" }
const taka = (n: unknown) => `৳${Number(n || 0).toLocaleString("en-BD")}`

/** Side panel with the essentials of an order, without leaving the list. */
export default function OrderPeek({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const router = useRouter()
  const [order, setOrder] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const [high, setHigh] = useState(false)

  useEffect(() => {
    setOrder(null)
    setHigh(false)
    fetch(`/api/admin/orders/${orderId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setOrder)
      .catch(() => {
        toast.error("Could not load the order")
        onClose()
      })
    highRiskOrders([orderId]).then((list) => setHigh(list.length > 0))
  }, [orderId]) // eslint-disable-line react-hooks/exhaustive-deps

  const setStatus = async (status: string) => {
    if (!(await confirmDialog({ title: `Change ${order.orderNumber} to "${statusLabel(status)}"?`, description: "The customer may get a message.", confirmLabel: "Change status" }))) return
    setBusy(true)
    const res = await fetch(`/api/admin/orders/${orderId}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) })
    setBusy(false)
    if (!res.ok) return toast.error((await res.json().catch(() => ({}))).error || "Could not update")
    setOrder({ ...order, status })
    router.refresh()
  }

  const phone: string = order?.shippingPhone || ""
  const next = order?.status === "PENDING" ? "CONFIRMED" : order?.status === "CONFIRMED" ? "PROCESSING" : null
  return (
    <ThemeOverlay onClose={onClose} className="justify-end">
      <div role="dialog" aria-modal="true" aria-label="Order quick look" className="flex h-full w-full max-w-md flex-col bg-background shadow-xl sm:rounded-l-3xl">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <div className="flex-1">
            <p className="font-heading text-lg font-bold">{order?.orderNumber || "Loading…"}</p>
            {order && <p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" })}</p>}
          </div>
          {order && <StatusBadge status={order.status} />}
          <button type="button" autoFocus aria-label="Close quick look" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>

        {!order ? (
          <div className="flex-1 space-y-3 p-5" aria-hidden>
            {[24, 40, 28].map((h) => <div key={h} className="animate-pulse rounded-2xl bg-muted" style={{ height: h * 4 }} />)}
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {high && <p role="alert" className="rounded-2xl border border-danger-line bg-danger-soft p-3 font-semibold text-danger">High risk customer. Confirm by phone before sending.</p>}

              <section className={card}>
                <div className="flex items-start gap-3">
                  <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary font-heading text-base font-bold text-primary">{order.shippingName?.trim()[0]?.toUpperCase() || "?"}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{order.shippingName}</p>
                    <Link className="text-xs text-bunny-blue hover:underline" href={`/admin/customers/${phone}`}>{phone} · view history</Link>
                  </div>
                  <FraudCheckButton phone={phone} name={order.shippingName} />
                </div>
                <p className="mt-3 flex gap-2 text-xs text-muted-foreground"><MapPin className="h-4 w-4 shrink-0" />{[order.shippingAddress, order.shippingArea, order.shippingDistrict].filter(Boolean).join(", ")}</p>
                {order.note && <p className="mt-3 rounded-xl bg-warning-soft p-3 text-xs text-warning">{order.note}</p>}
                <div className="mt-3 flex gap-2">
                  <a className={round} href={`tel:${phone}`}><Phone className="h-4 w-4" />Call</a>
                  <a className={round} target="_blank" rel="noreferrer" href={`https://wa.me/88${phone.replace(/\D/g, "").replace(/^88/, "")}`}><MessageCircle className="h-4 w-4" />WhatsApp</a>
                  <a className={round} target="_blank" rel="noreferrer" href={`/print/orders/${order.id}/packing-slip`}><Printer className="h-4 w-4" />Slip</a>
                </div>
              </section>

              <section className={card}>
                <h3 className={heading}>{order.items.length} item(s)</h3>
                <ul className="space-y-3">
                  {order.items.map((i: any) => (
                    <li key={i.id} className="flex items-center gap-3">
                      {i.product?.images?.[0]?.url ? <img src={i.product.images[0].url} alt="" className="h-14 w-14 rounded-xl object-cover" /> : <span className="h-14 w-14 rounded-xl bg-muted" />}
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-xs font-semibold">{i.productName}</p>
                        <p className="text-xs text-muted-foreground">{[i.color, i.size].filter((x: string) => x && x !== "Default").join(" / ")} × {i.quantity}</p>
                      </div>
                      <p className="font-semibold">{taka(Number(i.price) * i.quantity)}</p>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 space-y-1 border-t border-border pt-3">
                  <p className="flex justify-between text-xs text-muted-foreground"><span>Delivery</span><span>{taka(order.shippingCharge)}</span></p>
                  <p className="flex items-baseline justify-between"><span className="font-semibold">Total</span><span className="font-heading text-xl font-bold">{taka(order.total)}</span></p>
                  <p className="flex items-center justify-between text-xs text-muted-foreground"><span>{PAY[order.paymentMethod] || statusLabel(order.paymentMethod)}</span><StatusBadge status={order.paymentStatus} size="sm" /></p>
                  {order.delivery?.consignmentId && <p className="text-xs text-muted-foreground">{order.delivery.courier} · {order.delivery.consignmentId}</p>}
                </div>
              </section>

              <section className={card}>
                <h3 className={heading}>Send a message</h3>
                <WhatsAppTemplates order={order} />
              </section>
            </div>

            <div className="flex gap-2 border-t border-border bg-card p-4">
              {next && <button type="button" disabled={busy} onClick={() => setStatus(next)} className="h-11 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-50">{next === "CONFIRMED" ? "Confirm order" : "Start processing"}</button>}
              <Link className={next ? round : `${round} h-11`} href={`/admin/orders/${order.id}`}>Open full order<ArrowRight className="h-4 w-4" /></Link>
            </div>
          </>
        )}
      </div>
    </ThemeOverlay>
  )
}
