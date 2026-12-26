"use client"

import { useSearchParams } from "next/navigation"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { statusLabel } from "@/components/admin/ui/StatusBadge"
import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

const box = "rounded-2xl border border-border bg-card p-4 space-y-3 text-sm"
const input = "h-10 px-3 rounded-lg border border-border text-sm"
const primary = "h-10 px-3.5 rounded-xl bg-primary text-white text-xs font-semibold disabled:opacity-40"
const secondary = "h-10 px-3.5 rounded-xl border border-border text-xs font-semibold disabled:opacity-40"
const detail = (i: any) => [i.color, i.size].filter((x: string) => x && x !== "Default").join(" / ")

type Pick = { variantId: string; label: string; price: number }

/** Type a product name or code and choose the exact colour or size. */
function ProductPick({ orderId, onPick }: { orderId: string; onPick: (p: Pick) => void }) {
  const [query, setQuery] = useState("")
  const [found, setFound] = useState<any[]>([])
  const search = async (q: string) => {
    setQuery(q)
    if (q.trim().length < 2) return setFound([])
    const res = await fetch(`/api/admin/orders/${orderId}/edit?q=${encodeURIComponent(q)}`)
    if (res.ok) setFound(await res.json())
  }
  return (
    <div>
      <input className={`${input} w-full`} aria-label="Product name or code" placeholder="Type a product name or code" value={query} onChange={(e) => search(e.target.value)} />
      {found.map((v) => (
        <button
          key={v.variantId} type="button" disabled={v.stock < 1}
          className="block w-full text-left px-3 py-1.5 rounded-lg hover:bg-muted disabled:opacity-40"
          onClick={() => {
            onPick({ variantId: v.variantId, label: `${v.name} ${detail(v)}`, price: v.price })
            setQuery("")
            setFound([])
          }}
        >
          {v.name} <span className="text-muted-foreground">{detail(v)} · ৳{v.price} · {v.stock} in stock</span>
        </button>
      ))}
    </div>
  )
}

/** Exchange and partial delivery, shown on an order once it has gone out. */
export default function AfterDelivery({ order }: { order: any }) {
  const isExchange = order.orderType === "EXCHANGE"
  const settled = order.partialItemsConfirmed
  const canExchange = !isExchange && (order.status === "DELIVERED" || (order.status === "PARTIALLY_DELIVERED" && settled))
  const canPartial = !isExchange && !settled && ["SHIPPED", "DELIVERED", "PARTIALLY_DELIVERED"].includes(order.status)
  const items: any[] = order.items || []

  const [data, setData] = useState<any>(null)
  const [mode, setMode] = useState<"exchange" | "partial" | null>(null)
  const [busy, setBusy] = useState(false)
  const [back, setBack] = useState<Record<string, { quantity: number; pick?: Pick }>>({})
  const [extras, setExtras] = useState<Pick[]>([])
  const [delivery, setDelivery] = useState("")
  const [note, setNote] = useState("")
  const [anyway, setAnyway] = useState(false)
  const [kept, setKept] = useState<Record<string, number>>({})
  const [cash, setCash] = useState("")
  const [via, setVia] = useState("BKASH")

  // the Exchange buttons elsewhere open this form straight away
  const wantsExchange = useSearchParams().get("exchange") === "1"
  useEffect(() => {
    if (wantsExchange && canExchange) setMode("exchange")
  }, [wantsExchange, canExchange])

  useEffect(() => {
    fetch(`/api/admin/orders/${order.id}/exchange`).then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => {})
  }, [order.id])

  const send = async (path: string, method: string, body: unknown, done: string) => {
    setBusy(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/${path}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      const out = await res.json()
      if (!res.ok) throw new Error(out.error || "Something went wrong")
      toast.success(done)
      if (path === "exchange" && method === "POST") window.location.href = `/admin/orders/${out.id}`
      else window.location.reload()
    } catch (e: any) {
      toast.error(e.message)
      setBusy(false)
    }
  }

  const ask = async (title: string, confirmLabel: string, then: () => void, description?: string) => {
    if (await confirmDialog({ title, confirmLabel, description })) then()
  }

  const chosen = Object.entries(back)
  const credit = chosen.reduce((s, [id, b]) => s + Number(items.find((i) => i.id === id)?.price || 0) * b.quantity, 0)
  const going = chosen.reduce((s, [, b]) => s + (b.pick?.price || 0) * b.quantity, 0) + extras.reduce((s, x) => s + x.price, 0)
  const difference = going - credit
  const exchanges: any[] = data?.exchanges || []

  if (!isExchange && !canExchange && !canPartial && !exchanges.length && !settled) return null

  return (
    <div className="space-y-3">
      {isExchange && (
        <div className={box}>
          <p className="font-bold">
            Exchange{data?.parent && <> for <Link className="underline" href={`/admin/orders/${data.parent.id}`}>{data.parent.orderNumber}</Link></>}
          </p>
          {items.filter((i) => i.exchangeReplacesItemId).map((i) => {
            const old = data?.parent?.items.find((x: any) => x.id === i.exchangeReplacesItemId)
            return (
              <div key={i.id} className="flex flex-wrap items-center gap-2">
                <span className="flex-1">{i.quantity}× {old?.productName || "old item"} comes back → {i.productName} {detail(i)}</span>
                {i.exchangeReturnStatus === "PENDING_PICKUP" && order.status !== "CANCELLED" ? (
                  <>
                    <button disabled={busy} className={primary} onClick={() => ask("Received the old item in good condition?", "Restock it", () => send("exchange", "PATCH", { action: "received", itemId: i.id, resellable: true }, "Back in stock"), "It goes back into stock.")}>Received, restock</button>
                    <button disabled={busy} className={secondary} onClick={() => ask("Received the old item damaged?", "Record as damaged", () => send("exchange", "PATCH", { action: "received", itemId: i.id, resellable: false }, "Received"), "It will not go back into stock.")}>Received, damaged</button>
                  </>
                ) : (
                  <span className="text-muted-foreground">
                    {i.exchangeReturnStatus === "RECEIVED_RESTOCKED" ? "Received, restocked" : i.exchangeReturnStatus === "RECEIVED_DAMAGED" ? "Received, damaged" : ""}
                  </span>
                )}
              </div>
            )
          })}
          {Number(order.exchangeRefundAmount) > 0 && (
            order.exchangeRefundPaidAt ? (
              <p className="text-success">Refund of ৳{Number(order.exchangeRefundAmount)} paid via {({ BKASH: "bKash", NAGAD: "Nagad", COD: "Cash on delivery" } as Record<string, string>)[order.exchangeRefundMethod || ""] || statusLabel(order.exchangeRefundMethod || "")}</p>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-warning">Refund owed to customer: ৳{Number(order.exchangeRefundAmount)}</span>
                <select className={input} value={via} onChange={(e) => setVia(e.target.value)} aria-label="Refund method">
                  {["BKASH", "NAGAD", "BANK", "CASH", "OTHER"].map((m) => <option key={m} value={m}>{({ BKASH: "bKash", NAGAD: "Nagad", COD: "Cash on delivery" } as Record<string, string>)[m] || statusLabel(m)}</option>)}
                </select>
                <button disabled={busy} className={primary} onClick={() => ask(`Record a refund of ৳${Number(order.exchangeRefundAmount)} as paid?`, "Mark refunded", () => send("exchange", "PATCH", { action: "refund_paid", method: via }, "Refund recorded"), `Paid by ${({ BKASH: "bKash", NAGAD: "Nagad", COD: "Cash on delivery" } as Record<string, string>)[via] || statusLabel(via)}. Only do this after sending the money.`)}>Mark refunded</button>
              </div>
            )
          )}
        </div>
      )}

      {(canExchange || canPartial || exchanges.length > 0 || settled) && (
        <div className={box}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex-1 font-bold">After delivery</span>
            {canPartial && <button className={secondary} onClick={() => setMode(mode === "partial" ? null : "partial")}>Partial delivery</button>}
            {canExchange && <button className={primary} onClick={() => setMode(mode === "exchange" ? null : "exchange")}>Start exchange</button>}
          </div>
          {settled && <p className="text-warning">Partly delivered. Cash collected: ৳{Number(order.partialCollectedAmount || 0)}. Kept: {items.map((i) => `${i.deliveredQuantity ?? i.quantity}/${i.quantity} ${i.productName}`).join(", ")}</p>}
          {exchanges.map((e) => (
            <p key={e.id}><Link className="underline font-semibold" href={`/admin/orders/${e.id}`}>{e.orderNumber}</Link> · {statusLabel(e.status)} · ৳{Number(e.total)}</p>
          ))}

          {mode === "partial" && canPartial && (
            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-muted-foreground">How many of each did the customer keep?</p>
              {items.map((i) => (
                <label key={i.id} className="flex items-center gap-2">
                  <span className="flex-1">{i.productName} {detail(i)} (sent {i.quantity})</span>
                  <input type="number" min={0} max={i.quantity} className={`${input} w-20`} value={kept[i.id] ?? i.quantity} onChange={(e) => setKept({ ...kept, [i.id]: Number(e.target.value) })} />
                </label>
              ))}
              <label className="flex items-center gap-2">
                <span className="flex-1">Cash the courier collected (৳)</span>
                <input type="number" min={0} className={`${input} w-32`} value={cash} onChange={(e) => setCash(e.target.value)} />
              </label>
              <button disabled={busy || cash === ""} className={primary}
                onClick={() => ask("Save this partial delivery?", "Save", () => send("partial-delivery", "POST", { quantities: Object.fromEntries(items.map((i) => [i.id, kept[i.id] ?? i.quantity])), collected: cash }, "Partial delivery recorded"), `Cash collected ৳${cash}. Items not kept go back into stock.`)}>
                Save, return the rest to stock
              </button>
            </div>
          )}

          {mode === "exchange" && canExchange && (
            <div className="space-y-3 border-t border-border pt-3">
              {items.filter((i) => (i.deliveredQuantity ?? i.quantity) > 0).map((i) => (
                <div key={i.id} className="space-y-1">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={!!back[i.id]} onChange={(e) => {
                      const next = { ...back }
                      if (e.target.checked) next[i.id] = { quantity: 1 }
                      else delete next[i.id]
                      setBack(next)
                    }} />
                    <span className="flex-1">{i.productName} {detail(i)} · ৳{Number(i.price)}</span>
                    {back[i.id] && i.quantity > 1 && (
                      <input type="number" min={1} max={i.deliveredQuantity ?? i.quantity} aria-label="Quantity coming back" className={`${input} w-16`} value={back[i.id].quantity}
                        onChange={(e) => setBack({ ...back, [i.id]: { ...back[i.id], quantity: Math.max(1, Number(e.target.value) || 1) } })} />
                    )}
                  </label>
                  {back[i.id] && (back[i.id].pick ? (
                    <p className="pl-6">→ {back[i.id].pick!.label} · ৳{back[i.id].pick!.price} <button type="button" className="underline min-h-10 px-1" onClick={() => setBack({ ...back, [i.id]: { quantity: back[i.id].quantity } })}>change</button></p>
                  ) : (
                    <div className="pl-6"><ProductPick orderId={order.id} onPick={(pick) => setBack({ ...back, [i.id]: { ...back[i.id], pick } })} /></div>
                  ))}
                </div>
              ))}

              <div className="space-y-1">
                <p className="text-muted-foreground">Extra items in the same parcel (optional)</p>
                {extras.map((x, n) => (
                  <p key={n}>{x.label} · ৳{x.price} <button type="button" className="underline min-h-10 px-1" onClick={() => setExtras(extras.filter((_, i) => i !== n))}>remove</button></p>
                ))}
                <ProductPick orderId={order.id} onPick={(pick) => setExtras([...extras, pick])} />
              </div>

              <label className="flex items-center gap-2">
                <span className="flex-1">Delivery charge for this parcel (৳)</span>
                <input type="number" min={0} className={`${input} w-32`} value={delivery} onChange={(e) => setDelivery(e.target.value)} />
              </label>
              <input className={`${input} w-full`} aria-label="Note for the rider" placeholder="Note for the rider (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={anyway} onChange={(e) => setAnyway(e.target.checked)} />
                Allow even if more than {data?.windowDays ?? 7} days since delivery
              </label>
              <p className="font-semibold">
                Rider collects ৳{Math.max(0, difference) + (Number(delivery) || 0)}
                {difference < 0 && <span className="text-warning"> · you will owe the customer ৳{-difference}</span>}
              </p>
              <button disabled={busy || delivery === "" || Number(delivery) < 0 || !chosen.length || chosen.some(([, b]) => !b.pick)} className={primary}
                onClick={() => send("exchange", "POST", {
                  returns: chosen.map(([orderItemId, b]) => ({ orderItemId, newVariantId: b.pick!.variantId, quantity: b.quantity })),
                  extras: extras.map((x) => ({ variantId: x.variantId })),
                  deliveryCharge: Number(delivery), note, ignoreWindow: anyway,
                }, "Exchange created")}>
                Create exchange order
              </button>
              {delivery === "" && <p className="text-muted-foreground">Type the delivery charge (0 if free) to continue.</p>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
