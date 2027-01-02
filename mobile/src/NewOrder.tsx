import { useEffect, useRef, useState } from "react"
import { Alert, BackHandler, Image, Pressable, ScrollView, View } from "react-native"
import * as Clipboard from "expo-clipboard"
import { api } from "./api"
import { useProducts } from "./useList"
import { Product, Variant, variantLabel } from "./types"
import { Button, Card, Chip, colors, Field, Header, Icon, money, Search, Sheet, Skeleton, Stepper, T, useToast } from "./ui"

type Line = { productId: string; variantId: string; name: string; size: string; color: string; price: number; stock: number; quantity: number; image?: string }
type Read = {
  name: string; phone: string; address: string; district: string; division: string; deliveryCharge: number | null
  found: { code: string; quantity: number; product: Product | null }[]
}

const STEPS = ["Customer", "Products", "Check"]
const CHANNELS = [["FACEBOOK", "Facebook"], ["WHATSAPP", "WhatsApp"], ["INSTAGRAM", "Instagram"], ["PHONE", "Phone"], ["OTHER", "Other"]]
const PAYMENTS = [["COD", "Cash on delivery"], ["BKASH", "bKash"], ["NAGAD", "Nagad"], ["CASH", "Cash"]]
const newKey = () => `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
const empty = { name: "", phone: "", fullAddress: "", district: "", division: "", area: "" }

export default function NewOrder({ active, onDone }: { active: boolean; onDone: (orderId: string) => void }) {
  const [step, setStep] = useState(0)
  const [chat, setChat] = useState("")
  const [reading, setReading] = useState(false)
  const [missed, setMissed] = useState<string[]>([])
  const [lines, setLines] = useState<Line[]>([])
  const [address, setAddress] = useState(empty)
  const [districts, setDistricts] = useState<Record<string, string[]>>({})
  const [channel, setChannel] = useState("FACEBOOK")
  const [payment, setPayment] = useState("COD")
  const [paid, setPaid] = useState(false)
  const [delivery, setDelivery] = useState("")
  // false once a person or the chat has set the charge
  const [auto, setAuto] = useState(true)
  const [picking, setPicking] = useState<"" | "product" | "district">("")
  const [query, setQuery] = useState("")
  const [busy, setBusy] = useState(false)
  // one key per order, so pressing twice cannot create it twice
  const key = useRef(newKey())
  const toast = useToast()

  useEffect(() => {
    if (active && !Object.keys(districts).length) api<Record<string, string[]>>("/api/app/districts").then(setDistricts).catch(() => {})
  }, [active])

  useEffect(() => {
    if (!active || step === 0) return
    const listener = BackHandler.addEventListener("hardwareBackPress", () => { setStep((s) => s - 1); return true })
    return () => listener.remove()
  }, [active, step])

  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0)
  const pieces = lines.reduce((s, l) => s + l.quantity, 0)
  const total = subtotal + (Number(delivery) || 0)

  useEffect(() => {
    if (!auto || !address.district) return
    let current = true
    api<{ charge: number }>(`/api/store/shipping-estimate?district=${encodeURIComponent(address.district)}&subtotal=${subtotal}&qty=${pieces}`)
      .then((r) => { if (current) setDelivery(String(r.charge)) })
      .catch(() => {})
    return () => { current = false }
  }, [auto, address.district, subtotal, pieces])

  function add(p: Product, v: Variant, quantity = 1) {
    setLines((all) => {
      const had = all.find((l) => l.variantId === v.id)
      const want = Math.min(v.stock, (had?.quantity ?? 0) + quantity)
      const line = { productId: p.id, variantId: v.id, name: p.name, size: v.size, color: v.color, price: v.price, stock: v.stock, quantity: want, image: v.image ?? p.images[0] }
      return had ? all.map((l) => (l.variantId === v.id ? line : l)) : [...all, line]
    })
  }
  const setQuantity = (id: string, q: number) =>
    setLines((all) => (q < 1 ? all.filter((l) => l.variantId !== id) : all.map((l) => (l.variantId === id ? { ...l, quantity: q } : l))))

  async function fill(text: string) {
    if (!text.trim()) return toast("Copy the customer's message first", true)
    setChat(text)
    setReading(true)
    try {
      const read = await api<Read>("/api/app/parse-chat", "POST", { text })
      setAddress((a) => ({
        name: read.name || a.name, phone: read.phone || a.phone, fullAddress: read.address || a.fullAddress,
        division: read.division || a.division, district: read.district || a.district, area: read.district ? "" : a.area,
      }))
      if (read.deliveryCharge !== null) setDelivery(String(read.deliveryCharge))
      setAuto(read.deliveryCharge === null)
      const not: string[] = []
      for (const f of read.found) {
        const v = f.product?.variants.length === 1 ? f.product.variants[0] : f.product?.variants.find((x) => x.sku.replace(/[^a-z0-9]/gi, "").toUpperCase() === f.code)
        if (!f.product || !v || v.stock < 1) not.push(f.code)
        else add(f.product, v, f.quantity)
      }
      setMissed(not)
      toast("Filled in. Please check it.")
    } catch (e: any) {
      toast(e.message, true)
    }
    setReading(false)
  }

  function reset() {
    setStep(0); setLines([]); setAddress(empty); setChat(""); setMissed([]); setDelivery(""); setAuto(true); setPaid(false); setPayment("COD")
    key.current = newKey()
  }

  function forward() {
    if (step === 0) {
      if (!address.name.trim() || !address.phone.trim()) return toast("Enter the customer's name and phone", true)
      if (!address.fullAddress.trim() || !address.district) return toast("Enter the address and choose the district", true)
    }
    if (step === 1 && !lines.length) return toast("Add at least one product", true)
    setStep(step + 1)
  }

  async function save() {
    setBusy(true)
    try {
      const out = await api<{ orderId: string }>("/api/admin/orders/manual", "POST", {
        items: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, name: l.name, size: l.size, color: l.color, quantity: l.quantity })),
        address, paymentMethod: payment, markPaid: paid, shippingCharge: Number(delivery) || 0, channel, clientOrderId: key.current,
      })
      reset()
      toast("Order created")
      onDone(out.orderId)
    } catch (e: any) {
      toast(e.message, true)
    }
    setBusy(false)
  }

  const started = !!(chat || address.name || address.phone || lines.length)
  const clear = () => Alert.alert("Clear this order?", "Everything typed here is removed.", [{ text: "No" }, { text: "Yes", onPress: reset }])

  return (
    <View style={{ flex: 1 }}>
      <Header title="New order" onBack={step ? () => setStep(step - 1) : undefined}
        action={started ? <Pressable accessibilityRole="button" onPress={clear} hitSlop={12}><T w="bold" color={colors.navySoft}>Clear</T></Pressable> : undefined}>
        <View style={{ flexDirection: "row", gap: 6, paddingHorizontal: 16, paddingBottom: 12 }}>
          {STEPS.map((s, i) => (
            <View key={s} style={{ flex: 1, borderTopWidth: 4, borderColor: i <= step ? colors.blush : "rgba(255,255,255,0.22)", paddingTop: 5 }}>
              <T w="bold" size={12} color={i <= step ? "#fff" : colors.navySoft}>{s}</T>
            </View>
          ))}
        </View>
      </Header>

      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} keyboardShouldPersistTaps="handled">
        {step === 0 && (
          <>
            <Card>
              <T w="bold">Paste the chat</T>
              <Field label="Customer's message" placeholder="Name, number, address, product code" value={chat} onChangeText={setChat} multiline />
              <Button title={chat.trim() ? "Fill from this message" : "Paste and fill"} icon="clipboard" tone="soft" busy={reading} onPress={async () => fill(chat.trim() ? chat : await Clipboard.getStringAsync())} />
            </Card>
            <Field label="Name" value={address.name} onChangeText={(t) => setAddress((a) => ({ ...a, name: t }))} />
            <Field label="Phone" value={address.phone} keyboardType="phone-pad" onChangeText={(t) => setAddress((a) => ({ ...a, phone: t }))} />
            <Field label="Address" value={address.fullAddress} multiline onChangeText={(t) => setAddress((a) => ({ ...a, fullAddress: t }))} />
            <Button title={address.district ? `District: ${address.district}` : "Choose district"} icon="map-pin" tone="plain" onPress={() => { setQuery(""); setPicking("district") }} />
            <T size={13} color={colors.muted}>Came from</T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{CHANNELS.map(([v, label]) => <Chip key={v} title={label} on={channel === v} onPress={() => setChannel(v)} />)}</View>
          </>
        )}

        {step > 0 && (
          <>
            {step === 2 && (
              <Card>
                <T w="bold">{address.name}, {address.phone}</T>
                <T size={13} color={colors.muted}>{address.fullAddress}, {address.district}</T>
              </Card>
            )}
            {missed.length > 0 && <Card style={{ backgroundColor: colors.softRed }}><T color={colors.red}>Not found or sold out, add by hand: {missed.join(", ")}</T></Card>}
            {lines.map((l) => (
              <Card key={l.variantId} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.fur, overflow: "hidden" }}>{l.image && <Image source={{ uri: l.image }} style={{ width: 48, height: 48 }} />}</View>
                <View style={{ flex: 1 }}>
                  <T w="bold" numberOfLines={2}>{l.name}</T>
                  <T size={13} color={colors.muted}>{variantLabel(l)}, {money(l.price)}</T>
                </View>
                <Stepper label={`quantity of ${l.name}`} value={l.quantity} max={l.stock} onChange={(n) => setQuantity(l.variantId, n)} />
              </Card>
            ))}
            <Button title={lines.length ? "Add another product" : "Add a product"} icon="plus" tone="plain" onPress={() => { setQuery(""); setPicking("product") }} />
          </>
        )}

        {step === 2 && (
          <>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{PAYMENTS.map(([v, label]) => <Chip key={v} title={label} on={payment === v} onPress={() => setPayment(v)} />)}</View>
            <View style={{ flexDirection: "row" }}><Chip title={paid ? "✓ Already paid" : "Mark as already paid"} on={paid} onPress={() => setPaid((x) => !x)} /></View>
            <Field label="Delivery charge (৳)" value={delivery} keyboardType="number-pad" onChangeText={(t) => { setAuto(false); setDelivery(t) }} />
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T color={colors.muted}>Products</T><T>{money(subtotal)}</T></View>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T color={colors.muted}>Delivery</T><T>{money(Number(delivery) || 0)}</T></View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><T w="bold">Total</T><T w="display" size={28}>{money(total)}</T></View>
            </Card>
          </>
        )}
      </ScrollView>

      <View style={{ padding: 12, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.line }}>
        {step < 2
          ? <Button title={step === 0 ? "Next: products" : "Next: check"} disabled={reading} onPress={forward} />
          : <Button title={`Create order, ${money(total)}`} busy={busy} disabled={!lines.length} onPress={save} />}
      </View>

      <Sheet visible={picking === "product"} onClose={() => setPicking("")} title="Add a product">
        {picking === "product" && <Picker query={query} setQuery={setQuery} onPick={(p, v, n) => { add(p, v, n); setMissed([]); setPicking("") }} />}
      </Sheet>
      <Sheet visible={picking === "district"} onClose={() => setPicking("")} title="District">
        <Search value={query} onChange={setQuery} placeholder="Search district" />
        <ScrollView keyboardShouldPersistTaps="handled">
          {!Object.keys(districts).length && <Skeleton height={44} />}
          {Object.entries(districts).flatMap(([division, list]) => list.map((d) => ({ d, division })))
            .filter((x) => x.d.toLowerCase().includes(query.toLowerCase()))
            .sort((a, b) => a.d.localeCompare(b.d))
            .map(({ d, division }) => (
              <Pressable key={d} accessibilityRole="button" style={{ minHeight: 48, justifyContent: "center", borderBottomWidth: 1, borderColor: colors.line }}
                onPress={() => { setAddress((a) => ({ ...a, district: d, division, area: "" })); setAuto(true); setPicking("") }}>
                <T w={address.district === d ? "bold" : "body"}>{d}</T>
              </Pressable>
            ))}
        </ScrollView>
      </Sheet>
    </View>
  )
}

/** Search, tap a product, tap a size, choose how many. */
function Picker({ query, setQuery, onPick }: { query: string; setQuery: (q: string) => void; onPick: (p: Product, v: Variant, quantity: number) => void }) {
  const list = useProducts(query)
  const [product, setProduct] = useState<Product | null>(null)
  const [variant, setVariant] = useState<Variant | null>(null)
  const [quantity, setQuantity] = useState(1)

  const choose = (p: Product) => {
    const inStock = p.variants.filter((v) => v.stock > 0)
    setProduct(p); setVariant(inStock.length === 1 ? inStock[0] : null); setQuantity(1)
  }

  return (
    <>
      <Search value={query} onChange={(t) => { setProduct(null); setQuery(t) }} placeholder="Name or code" />
      {!!list.error && <T color={colors.red}>{list.error}</T>}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
        {list.loading && !list.rows.length && <Skeleton rows={3} height={64} />}
        {!list.loading && !list.rows.length && <T color={colors.muted}>No products found</T>}
        {(product ? [product] : list.rows).map((p) => (
          <Pressable key={p.id} accessibilityRole="button" onPress={() => (product ? setProduct(null) : choose(p))}>
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.fur, overflow: "hidden" }}>{p.images[0] && <Image source={{ uri: p.images[0] }} style={{ width: 48, height: 48 }} />}</View>
              <View style={{ flex: 1 }}><T w="bold" numberOfLines={2}>{p.name}</T><T size={13} color={colors.muted}>{money(p.price)}</T></View>
              <Icon name={product ? "x" : "chevron-right"} color={colors.muted} />
            </Card>
          </Pressable>
        ))}
        {product && (
          <>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {product.variants.map((v) => <Chip key={v.id} disabled={v.stock < 1} on={variant?.id === v.id} title={`${variantLabel(v)}, ${v.stock ? `${v.stock} left` : "sold out"}`} onPress={() => { setVariant(v); setQuantity(1) }} />)}
              {!product.variants.length && <T color={colors.muted}>This product has no sizes, so it cannot be sold yet.</T>}
            </View>
            {variant && (
              <>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <T w="bold">Quantity</T>
                  <Stepper label="quantity" value={quantity} min={1} max={variant.stock} onChange={setQuantity} />
                </View>
                <Button title={`Add ${quantity} to order, ${money(variant.price * quantity)}`} onPress={() => onPick(product, variant, quantity)} />
              </>
            )}
          </>
        )}
      </ScrollView>
    </>
  )
}
