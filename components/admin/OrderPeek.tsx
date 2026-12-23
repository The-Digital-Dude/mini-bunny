"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import WhatsAppTemplates from "@/components/admin/WhatsAppTemplates"
import FraudResult from "@/components/admin/FraudResult"

const button = "h-9 px-3.5 rounded-xl border border-slate-200 text-xs font-semibold disabled:opacity-40 inline-flex items-center"

/** Side panel with the essentials of an order, without leaving the list. */
export default function OrderPeek({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const router = useRouter()
  const [order, setOrder] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const [check, setCheck] = useState(false)

  useEffect(() => {
    setOrder(null)
    setCheck(false)
    fetch(`/api/admin/orders/${orderId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setOrder)
      .catch(() => {
        toast.error("Could not load the order")
        onClose()
      })
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", esc)
    return () => window.removeEventListener("keydown", esc)
  }, [orderId]) // eslint-disable-line react-hooks/exhaustive-deps

  const setStatus = async (status: string) => {
    setBusy(true)
    const res = await fetch(`/api/admin/orders/${orderId}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) })
    setBusy(false)
    if (!res.ok) return toast.error((await res.json().catch(() => ({}))).error || "Could not update")
    setOrder({ ...order, status })
    router.refresh()
  }

  const phone: string = order?.shippingPhone || ""
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <button className="flex-1 cursor-default" aria-label="Close quick look" onClick={onClose} />
      <div role="dialog" aria-label="Order quick look" className="w-full max-w-md overflow-y-auto bg-white p-5 space-y-4 text-sm text-left text-slate-800">
        <div className="flex items-center gap-2">
          <p className="font-mono font-bold text-base flex-1">{order?.orderNumber || "Loading…"}</p>
          {order && <StatusBadge status={order.status} size="sm" />}
          <button className={button} onClick={onClose}>Close</button>
        </div>
        {order && (
          <>
            <div>
              <p className="font-semibold">{order.shippingName}</p>
              <p><Link className="underline" href={`/admin/customers/${phone}`}>{phone}</Link></p>
              <p className="text-slate-500">{[order.shippingAddress, order.shippingArea, order.shippingDistrict].filter(Boolean).join(", ")}</p>
              {order.note && <p className="mt-1 rounded-lg bg-amber-50 p-2 text-amber-900">{order.note}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <a className={button} href={`tel:${phone}`}>Call</a>
              <a className={button} target="_blank" rel="noreferrer" href={`https://wa.me/88${phone.replace(/\D/g, "").replace(/^88/, "")}`}>WhatsApp</a>
              <button className={button} onClick={() => setCheck(true)}>Fraud check</button>
              <a className={button} target="_blank" rel="noreferrer" href={`/print/orders/${order.id}/packing-slip`}>Packing slip</a>
            </div>
            <WhatsAppTemplates order={order} />
            {check && <FraudResult phone={phone} showOrders={false} />}
            <div className="divide-y divide-slate-100 border-y border-slate-100">
              {order.items.map((i: any) => (
                <div key={i.id} className="flex items-center gap-3 py-2">
                  {i.product?.images?.[0]?.url && <img src={i.product.images[0].url} alt="" className="h-12 w-12 rounded-lg object-cover" />}
                  <span className="flex-1">{i.productName} <span className="text-slate-500">{[i.color, i.size].filter((x: string) => x && x !== "Default").join(" / ")}</span></span>
                  <span className="whitespace-nowrap">{i.quantity} × ৳{Number(i.price)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-0.5">
              <p className="flex justify-between"><span>Delivery</span><span>৳{Number(order.shippingCharge)}</span></p>
              <p className="flex justify-between font-bold"><span>Total ({order.paymentMethod}, {order.paymentStatus})</span><span>৳{Number(order.total).toLocaleString()}</span></p>
              {order.delivery?.consignmentId && <p className="text-slate-500">{order.delivery.courier} · {order.delivery.consignmentId}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {order.status === "PENDING" && <button disabled={busy} className={button} onClick={() => setStatus("CONFIRMED")}>Confirm</button>}
              {["PENDING", "CONFIRMED"].includes(order.status) && <button disabled={busy} className={button} onClick={() => setStatus("PROCESSING")}>Processing</button>}
              <Link className="h-9 px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center" href={`/admin/orders/${order.id}`}>Open full order</Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
