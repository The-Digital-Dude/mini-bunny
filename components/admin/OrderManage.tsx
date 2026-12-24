"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useEffect } from "react"
import { Pencil, Trash2, XCircle, X } from "lucide-react"

type Line = { id?: string; variantId: string; name: string; detail: string; price: number; quantity: number }

const input = "w-full h-9 px-3 rounded-lg border border-border text-sm"
const button = "inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border text-xs font-semibold disabled:opacity-50"
const detailOf = (size: string, color: string) => [color, size].filter((x) => x && x !== "Default").join(" / ")

/** Edit, cancel and delete buttons for one order. */
export default function OrderManage({ order }: { order: any }) {
  const router = useRouter()
  const [open, setOpen] = useState<"edit" | "cancel" | "delete" | null>(null)
  const [busy, setBusy] = useState(false)
  const [notify, setNotify] = useState(false)
  const [reason, setReason] = useState("")
  const [form, setForm] = useState({ name: "", phone: "", address: "", note: "", shippingCharge: 0, discount: 0 })
  const [lines, setLines] = useState<Line[]>([])
  const [query, setQuery] = useState("")
  const [found, setFound] = useState<any[]>([])

  const booked = order.delivery?.consignmentId
    ? ` A courier parcel (${order.delivery.consignmentId}) is booked; cancel it with the courier too.`
    : ""

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null)
    window.addEventListener("keydown", esc)
    return () => window.removeEventListener("keydown", esc)
  }, [open])

  const show = (what: "edit" | "cancel" | "delete") => {
    setNotify(false)
    setReason("")
    setQuery("")
    setFound([])
    if (what === "edit") {
      setForm({
        name: order.shippingName || "",
        phone: order.shippingPhone || "",
        address: order.shippingAddress || "",
        note: order.note || "",
        shippingCharge: Number(order.shippingCharge) || 0,
        discount: Number(order.discount) || 0,
      })
      setLines((order.items || []).map((i: any) => ({
        id: i.id, variantId: i.variantId, name: i.productName, detail: detailOf(i.size, i.color),
        price: Number(i.price), quantity: i.quantity,
      })))
    }
    setOpen(what)
  }

  const search = async (q: string) => {
    setQuery(q)
    if (q.trim().length < 2) return setFound([])
    const res = await fetch(`/api/admin/orders/${order.id}/edit?q=${encodeURIComponent(q)}`)
    if (res.ok) setFound(await res.json())
  }

  const send = async (url: string, method: string, body: unknown, done: string) => {
    // opened now, while this is still a click, so the browser does not block it
    const chat = notify ? window.open("", "_blank") : null
    setBusy(true)
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Something went wrong")
      if (chat) {
        if (data.waLink) chat.location.href = data.waLink
        else chat.close()
      }
      toast.success(done)
      // the page keeps its own copy of the order, so load it fresh
      if (method === "DELETE") {
        router.push("/admin/orders")
        router.refresh()
      } else window.location.reload()
    } catch (e: any) {
      chat?.close()
      toast.error(e.message)
      setBusy(false)
    }
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0)
  const total = Math.max(0, subtotal - form.discount + form.shippingCharge + Number(order.giftWrapCharge || 0) - Number(order.giftCardDiscount || 0))

  const tell = (
    <label className="flex items-center gap-2 text-sm text-foreground">
      <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
      Tell the customer (email / SMS if set up, and open WhatsApp)
    </label>
  )

  return (
    <>
      <button type="button" onClick={() => show("edit")} className={`${button} border-border bg-card text-foreground`}>
        <Pencil className="h-3.5 w-3.5" /> Edit
      </button>
      {order.status !== "CANCELLED" && (
        <button type="button" onClick={() => show("cancel")} className={`${button} border-warning-line bg-warning-soft text-warning`}>
          <XCircle className="h-3.5 w-3.5" /> Cancel order
        </button>
      )}
      <button type="button" onClick={() => show("delete")} className={`${button} border-danger-line bg-danger-soft text-danger`}>
        <Trash2 className="h-3.5 w-3.5" /> Delete
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg my-8 rounded-2xl bg-card p-5 space-y-4 text-left shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">
                {open === "edit" ? "Edit" : open === "cancel" ? "Cancel" : "Delete"} {order.orderNumber}
              </h2>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-muted"><X className="h-4 w-4" /></button>
            </div>

            {open === "edit" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-muted-foreground">Name
                    <input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </label>
                  <label className="text-xs font-semibold text-muted-foreground">Phone
                    <input className={input} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </label>
                </div>
                <label className="block text-xs font-semibold text-muted-foreground">Address
                  <textarea className={`${input} h-20 py-2`} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </label>
                <label className="block text-xs font-semibold text-muted-foreground">Note
                  <textarea className={`${input} h-16 py-2`} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                </label>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground">Products</p>
                  {lines.map((l, n) => (
                    <div key={l.id || l.variantId} className="flex items-center gap-2 text-sm">
                      <span className="flex-1">{l.name}{l.detail && <span className="text-muted-foreground"> ({l.detail})</span>} · ৳{l.price}</span>
                      <input
                        type="number" min={1} aria-label={`Quantity of ${l.name}`} className={`${input} w-16`} value={l.quantity}
                        onChange={(e) => setLines(lines.map((x, i) => (i === n ? { ...x, quantity: Math.max(1, Math.floor(Number(e.target.value) || 1)) } : x)))}
                      />
                      <button type="button" aria-label={`Remove ${l.name}`} onClick={() => setLines(lines.filter((_, i) => i !== n))} className="flex h-10 w-10 shrink-0 items-center justify-center text-danger">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <input className={input} aria-label="Add a product" placeholder="Add a product: type its name or code" value={query} onChange={(e) => search(e.target.value)} />
                  {found.map((v) => (
                    <button
                      key={v.variantId} type="button"
                      className="block w-full text-left text-sm px-3 py-1.5 rounded-lg hover:bg-muted"
                      onClick={() => {
                        const at = lines.findIndex((l) => l.variantId === v.variantId)
                        setLines(at >= 0
                          ? lines.map((l, i) => (i === at ? { ...l, quantity: l.quantity + 1 } : l))
                          : [...lines, { variantId: v.variantId, name: v.name, detail: detailOf(v.size, v.color), price: v.price, quantity: 1 }])
                        setQuery("")
                        setFound([])
                      }}
                    >
                      {v.name} <span className="text-muted-foreground">{detailOf(v.size, v.color)} · ৳{v.price} · {v.stock} in stock</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-muted-foreground">Delivery charge (৳)
                    <input type="number" min={0} className={input} value={form.shippingCharge} onChange={(e) => setForm({ ...form, shippingCharge: Math.max(0, Number(e.target.value) || 0) })} />
                  </label>
                  <label className="text-xs font-semibold text-muted-foreground">Discount (৳)
                    <input type="number" min={0} className={input} value={form.discount} onChange={(e) => setForm({ ...form, discount: Math.max(0, Number(e.target.value) || 0) })} />
                  </label>
                </div>
                <p className="text-sm font-bold">New total: ৳{total.toLocaleString()}</p>
                {tell}
                <button type="button" disabled={busy} className={`${button} border-border bg-primary text-white`}
                  onClick={() => send(`/api/admin/orders/${order.id}/edit`, "PUT", { ...form, items: lines, notify }, "Order saved")}>
                  {busy ? "Saving…" : "Save changes"}
                </button>
              </>
            )}

            {open === "cancel" && (
              <>
                <p className="text-sm text-muted-foreground">The order stays in the list as Cancelled and its items go back to stock.{booked}</p>
                <input className={input} aria-label="Reason" placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
                {tell}
                <button type="button" disabled={busy} className={`${button} border-warning-line bg-warning text-white`}
                  onClick={() => send(`/api/admin/orders/${order.id}/cancel`, "POST", { reason, notify }, "Order cancelled")}>
                  {busy ? "Cancelling…" : "Cancel this order"}
                </button>
              </>
            )}

            {open === "delete" && (
              <>
                <p className="text-sm text-muted-foreground">
                  This removes {order.orderNumber} for good, with its history. It cannot be undone.
                  {!["CANCELLED", "RETURNED"].includes(order.status) && " Its items go back to stock."}{booked}
                </p>
                <button type="button" disabled={busy} className={`${button} border-danger-line bg-danger text-white`}
                  onClick={() => send(`/api/admin/orders/${order.id}`, "DELETE", null, "Order deleted")}>
                  {busy ? "Deleting…" : "Delete permanently"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
