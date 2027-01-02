"use client"

import { variantImage } from "@/lib/variantImage"
import Link from "next/link"
import { statusLabel } from "@/components/admin/ui/StatusBadge"
import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Trash2, AlertTriangle, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import type { CustomerRisk } from "@/lib/customerRisk"
import { CHANNELS, CHANNEL_LABEL } from "@/lib/channels"
import { parseChatOrder } from "@/lib/parseChatOrder"
import { DIVISIONS, getDistricts, getAreaSuggestions } from "@/lib/bangladeshAddress"

type Variant = {
  id: string
  size: string
  color: string
  stock: number
  price: string | null
  sku?: string
}

type Product = {
  id: string
  name: string
  price: string
  images: { url: string }[]
  variants: Variant[]
}

type LineItem = {
  productId: string
  variantId: string
  name: string
  size: string
  color: string
  price: number
  quantity: number
  stock: number
  image?: string
}

const RISK_COLORS: Record<string, string> = {
  LOW: "bg-success-soft text-success border-success-line",
  MEDIUM: "bg-warning-soft text-warning border-warning-line",
  HIGH: "bg-danger-soft text-danger border-danger-line",
}

export default function ManualOrderForm({ defaultChannel = "FACEBOOK" }: { defaultChannel?: string }) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [results, setResults] = useState<Product[]>([])
  const [searching, setSearching] = useState(false)
  const [items, setItems] = useState<LineItem[]>([])

  const [address, setAddress] = useState({
    name: "", phone: "", division: "", district: "", area: "", fullAddress: "",
  })
  const [channel, setChannel] = useState(defaultChannel)
  const [channelRef, setChannelRef] = useState("")
  const [paymentMethod, setPaymentMethod] = useState(defaultChannel === "POS" ? "CASH" : "COD")
  const [markPaid, setMarkPaid] = useState(defaultChannel === "POS")
  const [amountPaid, setAmountPaid] = useState("")
  const [split, setSplit] = useState(false)
  const [lines, setLines] = useState<{ method: string; amount: string; trxId: string }[]>([
    { method: "CASH", amount: "", trxId: "" },
    { method: "BKASH", amount: "", trxId: "" },
  ])
  const [discount, setDiscount] = useState("")
  const [shippingCharge, setShippingCharge] = useState(defaultChannel === "POS" ? "0" : "60")
  // follows the delivery zones until a charge is typed or was agreed in the chat
  const [shippingAuto, setShippingAuto] = useState(true)
  const clientOrderId = useRef(typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()))
  const isCounter = channel === "POS"
  const [note, setNote] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [risk, setRisk] = useState<CustomerRisk | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (search.trim().length < 2) {
      setResults([])
      return
    }
    setSearching(true)
    const t = setTimeout(() => {
      fetch(`/api/admin/products?search=${encodeURIComponent(search)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d) => setResults(Array.isArray(d) ? d : []))
        .catch(() => toast.error("Product search failed"))
        .finally(() => setSearching(false))
    }, 300)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (address.phone.trim().length < 6) {
      setRisk(null)
      return
    }
    debounceRef.current = setTimeout(() => {
      fetch(`/api/admin/customers/risk?phone=${encodeURIComponent(address.phone)}`)
        .then((r) => r.json())
        .then(setRisk)
        .catch(() => setRisk(null))
    }, 400)
  }, [address.phone])

  const [chat, setChat] = useState("")
  const [reading, setReading] = useState(false)

  async function fillFromChat() {
    const read = parseChatOrder(chat)
    // a charge agreed in the chat wins; otherwise the delivery zones decide
    if (read.deliveryCharge !== null && !isCounter) setShippingCharge(String(read.deliveryCharge))
    setShippingAuto(read.deliveryCharge === null)
    setAddress((a) => ({
      name: read.name || a.name, phone: read.phone || a.phone, fullAddress: read.address || a.fullAddress,
      division: read.division || a.division, district: read.district || a.district, area: read.district ? "" : a.area,
    }))
    setReading(true)
    const missed: string[] = []
    const plain = (s: string) => s.replace(/[^a-z0-9]/gi, "").toUpperCase()
    for (const { code, quantity } of read.codes) {
      // the search knows codes as they are written on the product, sometimes with a dash
      const list: Product[] = await fetch(`/api/admin/products?search=${encodeURIComponent(code)}`).then((r) => r.json()).then((d) => (Array.isArray(d) ? d : [])).catch(() => [])
      let hit = list.flatMap((p) => p.variants.map((v) => ({ p, v }))).find(({ v }) => plain(v.sku || "") === code)
      const named = list.filter((p) => plain(p.name).includes(code))
      if (!hit && named.length === 1 && named[0].variants.length === 1) hit = { p: named[0], v: named[0].variants[0] }
      if (!hit || hit.v.stock < 1) { missed.push(hit ? `${code} (out of stock)` : code); continue }
      const { p, v } = hit
      const take = Math.min(quantity, v.stock)
      setItems((all) => [...all.filter((i) => i.variantId !== v.id), { productId: p.id, variantId: v.id, name: p.name, size: v.size, color: v.color, price: Number(v.price ?? p.price), quantity: take, stock: v.stock, image: variantImage(p.images, v.size, v.color) }])
    }
    setReading(false)
    if (missed.length) toast.error(`Add by hand: ${missed.join(", ")}`)
    else toast.success("Filled from the message. Please check it.")
  }

  function addVariant(product: Product, variant: Variant) {
    const existing = items.find((i) => i.variantId === variant.id)
    if (existing && existing.quantity >= existing.stock) return void toast.error(`Only ${existing.stock} in stock`)
    if (existing) {
      setItems(items.map((i) => (i.variantId === variant.id ? { ...i, quantity: i.quantity + 1 } : i)))
    } else {
      setItems([
        ...items,
        {
          productId: product.id,
          variantId: variant.id,
          name: product.name,
          image: variantImage(product.images, variant.size, variant.color),
          size: variant.size,
          color: variant.color,
          price: Number(variant.price ?? product.price),
          quantity: 1,
          stock: variant.stock,
        },
      ])
    }
    toast.success(`Added ${product.name} (${variant.size}/${variant.color})`)
    // close the list, ready for the next search
    setSearch("")
    setResults([])
  }

  function updateQty(variantId: string, qty: number) {
    if (qty < 1) return
    const stock = items.find((i) => i.variantId === variantId)?.stock ?? 0
    if (qty > stock) return void toast.error(`Only ${stock} in stock`)
    setItems(items.map((i) => (i.variantId === variantId ? { ...i, quantity: qty } : i)))
  }

  function removeItem(variantId: string) {
    setItems(items.filter((i) => i.variantId !== variantId))
  }

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0)
  const discountNum = Math.min(subtotal, Math.max(0, Number(discount) || 0))
  const shippingNum = isCounter ? 0 : Math.max(0, Number(shippingCharge) || 0)
  const total = subtotal - discountNum + shippingNum

  const pieces = items.reduce((n, i) => n + i.quantity, 0)
  useEffect(() => {
    if (isCounter || !shippingAuto || !address.district) return
    let current = true
    fetch(`/api/store/shipping-estimate?${new URLSearchParams({ district: address.district, subtotal: String(subtotal), qty: String(pieces) })}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (current && d) setShippingCharge(String(d.charge)) })
      .catch(() => {})
    return () => { current = false }
  }, [isCounter, shippingAuto, address.district, subtotal, pieces])
  const lineSum = lines.reduce((s, l) => s + Math.max(0, Math.floor(Number(l.amount) || 0)), 0)
  const paidNum = split ? Math.min(total, lineSum) : markPaid ? total : Math.min(total, Math.max(0, Number(amountPaid) || 0))
  const due = total - paidNum

  async function handleSubmit() {
    if (items.length === 0) {
      toast.error("Add at least one product")
      return
    }
    if (!address.phone || (!isCounter && !address.name)) {
      toast.error(isCounter ? "Customer phone is required" : "Customer name and phone are required")
      return
    }
    if (split && lineSum > total) {
      toast.error("Split payments are more than the total")
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/orders/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payments: split ? lines.map((l) => ({ method: l.method, amount: Number(l.amount) || 0, trxId: l.trxId })) : undefined, items, address, paymentMethod, shippingCharge: shippingNum, note, markPaid, amountPaid: paidNum, discount: discountNum, channel, channelRef, clientOrderId: clientOrderId.current }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed to create order")
        return
      }
      toast.success(data.duplicate ? "Order was already saved" : "Order created")
      router.push(isCounter ? `/admin/orders/${data.orderId}/receipt` : `/admin/orders/${data.orderId}`)
    } catch {
      toast.error("Something went wrong")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-6">
        {!isCounter && (
          <Card>
            <CardHeader><CardTitle>Paste the customer&apos;s message</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <textarea aria-label="Customer's message" rows={4} value={chat} onChange={(e) => setChat(e.target.value)}
                placeholder={"Rahima Akter\n01712345678\nHouse 7, Road 3, Mirpur, Dhaka\nBLS03 x2"}
                className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
              <Button type="button" variant="outline" disabled={!chat.trim() || reading} onClick={fillFromChat}>{reading ? "Reading..." : "Fill the form"}</Button>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader><CardTitle>Add Products</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search products"
                placeholder="Search by name, or scan / type a code (e.g. BSB30) and press Enter"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key !== "Enter") return
                  e.preventDefault()
                  const q = search.trim()
                  if (!q) return
                  // scanners press Enter before the debounced search runs, so look the code up directly
                  const res = await fetch(`/api/admin/products?search=${encodeURIComponent(q)}`).then((r) => r.json()).catch(() => [])
                  const list: Product[] = Array.isArray(res) ? res : []
                  for (const p of list) {
                    const v = p.variants.find((x) => String(x.sku || "").toLowerCase() === q.toLowerCase())
                    if (v) {
                      if (v.stock > 0) addVariant(p, v)
                      else toast.error(`${p.name} is out of stock`)
                      setSearch("")
                      return
                    }
                  }
                  // many codes are only written in the product name, as (CapM04)
                  const plain = (t: string) => t.replace(/[^a-z0-9]/gi, "").toUpperCase()
                  const named = list.filter((p) => (p.name.match(/\(([^)]+)\)/g) ?? []).some((c) => plain(c) === plain(q)))
                  if (named.length === 1 && named[0].variants.length === 1) {
                    const [v] = named[0].variants
                    if (v.stock > 0) addVariant(named[0], v)
                    else toast.error(`${named[0].name} is out of stock`)
                    setSearch("")
                  }
                }}
                className="pl-9"
              />
            </div>
            {searching && <p className="text-sm text-muted-foreground">Searching...</p>}
            {results.length > 0 && (
              <div className="space-y-3 max-h-80 overflow-y-auto border rounded-md p-3">
                {[...results].sort((a, b) => Number(b.variants.some((v) => v.stock > 0)) - Number(a.variants.some((v) => v.stock > 0))).map((product) => (
                  <div key={product.id} className="flex gap-3 border-b pb-3 last:border-0 last:pb-0">
                    <div className="h-14 w-12 bg-muted rounded shrink-0 overflow-hidden">
                      {product.images[0]?.url && (
                        <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-muted-foreground mb-2">৳{Number(product.price).toLocaleString()}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {!product.variants.length && (
                          <Link href={`/admin/products/${product.id}`} target="_blank" className="text-xs font-semibold text-warning underline">
                            No size or stock set. Add it on the product page
                          </Link>
                        )}
                        {product.variants.map((v) => (
                          <button
                            key={v.id}
                            disabled={v.stock === 0}
                            onClick={() => addVariant(product, v)}
                            className="min-h-10 text-xs border border-border rounded-full px-3 hover:border-primary disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            {v.size}/{v.color} ({v.stock > 0 ? v.stock : "out of stock"}){v.sku ? ` · ${v.sku}` : ""}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {items.length > 0 && (
              <div className="space-y-3 pt-2 border-t">
                {items.map((item) => (
                  <div key={item.variantId} className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.size} / {item.color} · ৳{item.price}</p>
                    </div>
                    <Input
                      type="number"
                      min={1}
                      max={item.stock}
                      value={item.quantity}
                      onChange={(e) => updateQty(item.variantId, Number(e.target.value))}
                      className="w-16"
                      aria-label={`Quantity of ${item.name}`}
                    />
                    <span className="font-mono w-20 text-right">৳{(item.price * item.quantity).toLocaleString()}</span>
                    <Button variant="ghost" size="icon" aria-label={`Remove ${item.name}`} onClick={() => removeItem(item.variantId)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{isCounter ? "Customer" : "Customer & Shipping"}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input aria-label="Customer name" placeholder={isCounter ? "Name (optional)" : "Full Name"} value={address.name} onChange={(e) => setAddress({ ...address, name: e.target.value })} />
              <Input aria-label="Phone number" inputMode="tel" placeholder="Phone Number (01XXXXXXXXX)" value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} />
              {!isCounter && (<>
              <Select value={address.division || null} onValueChange={(v) => setAddress({ ...address, division: v || "", district: "", area: "" })}>
                <SelectTrigger aria-label="Division"><SelectValue placeholder="Division" /></SelectTrigger>
                <SelectContent>
                  {DIVISIONS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={address.district || null} onValueChange={(v) => setAddress({ ...address, district: v || "", area: "" })} disabled={!address.division}>
                <SelectTrigger aria-label="District"><SelectValue placeholder={address.division ? "District" : "Select division first"} /></SelectTrigger>
                <SelectContent>
                  {getDistricts(address.division).map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input
                aria-label="Area"
                list="manual-order-area-suggestions"
                placeholder={address.district ? "Area / Thana (e.g. Gulshan, Dhanmondi)" : "Select district first"}
                value={address.area}
                onChange={(e) => setAddress({ ...address, area: e.target.value })}
                disabled={!address.district}
                className="sm:col-span-2"
              />
              <datalist id="manual-order-area-suggestions">
                {getAreaSuggestions(address.district).map(a => <option key={a} value={a} />)}
              </datalist>
              <Input aria-label="Full address" placeholder="Full Address" value={address.fullAddress} onChange={(e) => setAddress({ ...address, fullAddress: e.target.value })} className="sm:col-span-2" />
              </>)}
            </div>

            {risk && risk.riskLevel !== "NEW" && (
              <div className={`p-3 rounded-md border text-xs flex items-center gap-2 ${RISK_COLORS[risk.riskLevel]}`}>
                {risk.riskLevel === "HIGH" ? <AlertTriangle className="h-4 w-4 shrink-0" /> : <ShieldCheck className="h-4 w-4 shrink-0" />}
                <span>
                  <strong>{statusLabel(risk.riskLevel)} risk</strong> — {risk.delivered} delivered / {risk.returnedOrCancelled} returned
                  {" "}({Math.round((risk.successRate ?? 0) * 100)}% success, {risk.totalOrders} past orders)
                </span>
              </div>
            )}

            <Input aria-label="Note" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Order source</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {CHANNELS.filter((c) => c !== "WEBSITE").map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={channel === c}
                  onClick={() => {
                    setChannel(c)
                    if (c === "POS") { setPaymentMethod("CASH"); setMarkPaid(true); setShippingCharge("0") }
                    else if (channel === "POS") { setPaymentMethod("COD"); setMarkPaid(false); setShippingCharge("60") }
                  }}
                  className={`min-h-10 px-3 rounded-full text-xs font-semibold border transition ${channel === c ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:border-primary"}`}
                >
                  {CHANNEL_LABEL[c]}
                </button>
              ))}
            </div>
            {!isCounter && (
              <Input aria-label="Chat handle or message link" placeholder="Chat handle / message link (optional)" value={channelRef} onChange={(e) => setChannelRef(e.target.value)} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Payment</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="mo-method" className="text-sm font-medium">Method</label>
              <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v || "COD")}>
                <SelectTrigger id="mo-method"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {isCounter ? <SelectItem value="CASH">Cash</SelectItem> : <SelectItem value="COD">Cash on Delivery</SelectItem>}
                  <SelectItem value="BKASH">bKash</SelectItem>
                  <SelectItem value="NAGAD">Nagad</SelectItem>
                  <SelectItem value="ROCKET">Rocket</SelectItem>
                  <SelectItem value="STORE_CREDIT">Store credit / gift card</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {!isCounter && (
              <div className="space-y-2">
                <label htmlFor="mo-ship" className="text-sm font-medium">Shipping Charge (৳)</label>
                <Input id="mo-ship" type="number" min="0" value={shippingCharge} onChange={(e) => { setShippingAuto(false); setShippingCharge(e.target.value) }} />
              </div>
            )}
            <div className="space-y-2">
              <label htmlFor="mo-discount" className="text-sm font-medium">Discount (৳)</label>
              <Input id="mo-discount" type="number" min="0" placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={split} onChange={(e) => setSplit(e.target.checked)} />
              Split payment (more than one method)
            </label>
            {split && (
              <div className="space-y-2 rounded-lg border p-3 bg-muted/30">
                {lines.map((l, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      aria-label="Payment method"
                      className="col-span-4 h-9 rounded-md border bg-background px-2 text-sm"
                      value={l.method}
                      onChange={(e) => setLines((ls) => ls.map((x, i) => (i === idx ? { ...x, method: e.target.value } : x)))}
                    >
                      <option value="CASH">Cash</option>
                      <option value="BKASH">bKash</option>
                      <option value="NAGAD">Nagad</option>
                      <option value="ROCKET">Rocket</option>
                      <option value="STORE_CREDIT">Store credit</option>
                    </select>
                    <Input
                      className="col-span-4 h-9"
                      type="number"
                      min="0"
                      aria-label="Amount" placeholder="৳ amount"
                      value={l.amount}
                      onChange={(e) => setLines((ls) => ls.map((x, i) => (i === idx ? { ...x, amount: e.target.value } : x)))}
                    />
                    <Input
                      className="col-span-3 h-9"
                      aria-label="Transaction ID" placeholder="Trx ID"
                      value={l.trxId}
                      onChange={(e) => setLines((ls) => ls.map((x, i) => (i === idx ? { ...x, trxId: e.target.value } : x)))}
                    />
                    <button
                      type="button"
                      aria-label="Remove payment line"
                      className="col-span-1 text-muted-foreground hover:text-destructive"
                      onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((_, i) => i !== idx) : ls))}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <div className="flex items-center justify-between text-xs">
                  <button type="button" className="text-bunny-blue underline" onClick={() => setLines((ls) => [...ls, { method: "CASH", amount: "", trxId: "" }])}>
                    + Add method
                  </button>
                  <span className={lineSum > total ? "text-destructive font-medium" : "text-muted-foreground"}>
                    Received ৳{lineSum.toLocaleString()} · Due ৳{Math.max(0, total - lineSum).toLocaleString()}
                  </span>
                </div>
              </div>
            )}
            {!split && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={markPaid} onChange={(e) => setMarkPaid(e.target.checked)} />
              Paid in full
            </label>
            )}
            {!split && !markPaid && (
              <div className="space-y-2">
                <label htmlFor="mo-paid" className="text-sm font-medium">Amount received now (৳) — rest is due (baki)</label>
                <Input id="mo-paid" type="number" min="0" placeholder="0" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Items</span><span>{items.reduce((n, i) => n + i.quantity, 0)}</span></div>
            {items.length > 0 && (
              <ul className="max-h-64 space-y-2 overflow-y-auto border-y border-border py-2">
                {items.map((i) => (
                  <li key={i.variantId} className="flex items-center gap-2">
                    <img src={i.image || "/placeholder.jpg"} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-muted object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-xs font-medium">{i.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {[i.size, i.color].filter((x) => x && x !== "Default" && x !== "One Size").join(" / ")}{" "}
                        {i.quantity} × ৳{i.price.toLocaleString()}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold">৳{(i.price * i.quantity).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>৳{subtotal.toLocaleString()}</span></div>
            {discountNum > 0 && <div className="flex justify-between text-bunny-error"><span>Discount</span><span>-৳{discountNum.toLocaleString()}</span></div>}
            {!isCounter && <div className="flex justify-between"><span className="text-muted-foreground">Shipping</span><span>৳{shippingNum.toLocaleString()}</span></div>}
            <div className="flex justify-between font-extrabold text-xl pt-2 border-t"><span>Total</span><span className="bg-secondary text-primary px-2 rounded">৳{total.toLocaleString()}</span></div>
            {due > 0 && <div className="flex justify-between font-semibold text-warning"><span>Due (baki)</span><span>৳{due.toLocaleString()}</span></div>}
            <Button className="w-full mt-4" disabled={submitting} onClick={handleSubmit}>
              {submitting ? "Saving..." : isCounter ? "Complete sale" : "Create Order"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
