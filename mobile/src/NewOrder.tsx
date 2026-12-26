import { useEffect, useRef, useState } from "react"
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { api } from "./api"
import { useProducts } from "./useList"
import { Product, Variant, variantLabel } from "./types"
import { Button, Card, Chip, colors, Field, money } from "./ui"

type Line = { productId: string; variantId: string; name: string; size: string; color: string; price: number; stock: number; quantity: number; image?: string }
type Read = {
  name: string; phone: string; address: string; district: string; division: string; deliveryCharge: number | null
  found: { code: string; quantity: number; product: Product | null }[]
}

const CHANNELS = [["FACEBOOK", "Facebook"], ["WHATSAPP", "WhatsApp"], ["INSTAGRAM", "Instagram"], ["PHONE", "Phone"], ["OTHER", "Other"]]
const PAYMENTS = [["COD", "Cash on delivery"], ["BKASH", "bKash"], ["NAGAD", "Nagad"], ["CASH", "Cash"]]
const newKey = () => `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
const empty = { name: "", phone: "", fullAddress: "", district: "", division: "", area: "" }

export default function NewOrder({ onDone }: { onDone: (orderId: string) => void }) {
  const [chat, setChat] = useState("")
  const [reading, setReading] = useState(false)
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

  useEffect(() => { api<Record<string, string[]>>("/api/app/districts").then(setDistricts).catch(() => {}) }, [])

  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0)
  const pieces = lines.reduce((s, l) => s + l.quantity, 0)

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
      const line = { productId: p.id, variantId: v.id, name: p.name, size: v.size, color: v.color, price: v.price, stock: v.stock, quantity: want, image: p.images[0] }
      return had ? all.map((l) => (l.variantId === v.id ? line : l)) : [...all, line]
    })
  }
  const setQuantity = (id: string, q: number) =>
    setLines((all) => (q < 1 ? all.filter((l) => l.variantId !== id) : all.map((l) => (l.variantId === id ? { ...l, quantity: Math.min(q, l.stock) } : l))))

  async function fill() {
    setReading(true)
    try {
      const read = await api<Read>("/api/app/parse-chat", "POST", { text: chat })
      setAddress((a) => ({
        name: read.name || a.name, phone: read.phone || a.phone, fullAddress: read.address || a.fullAddress,
        division: read.division || a.division, district: read.district || a.district, area: read.district ? "" : a.area,
      }))
      if (read.deliveryCharge !== null) setDelivery(String(read.deliveryCharge))
      setAuto(read.deliveryCharge === null)
      const missed: string[] = []
      for (const f of read.found) {
        const v = f.product?.variants.length === 1 ? f.product.variants[0] : f.product?.variants.find((x) => x.sku.replace(/[^a-z0-9]/gi, "").toUpperCase() === f.code)
        if (!f.product || !v || v.stock < 1) missed.push(f.code)
        else add(f.product, v, f.quantity)
      }
      Alert.alert("Please check the details", missed.length ? `Add these by hand: ${missed.join(", ")}` : "Filled from the message.")
    } catch (e: any) {
      Alert.alert("Could not read it", e.message)
    }
    setReading(false)
  }

  async function save() {
    if (!lines.length) return Alert.alert("No products", "Add at least one product.")
    if (!address.name.trim() || !address.phone.trim()) return Alert.alert("Not finished", "Enter the customer's name and phone.")
    if (!address.district || !address.fullAddress.trim()) return Alert.alert("Not finished", "Enter the address and choose the district.")
    setBusy(true)
    try {
      const out = await api<{ orderId: string }>("/api/admin/orders/manual", "POST", {
        items: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, name: l.name, size: l.size, color: l.color, quantity: l.quantity })),
        address, paymentMethod: payment, markPaid: paid, shippingCharge: Number(delivery) || 0, channel, clientOrderId: key.current,
      })
      setLines([]); setAddress(empty); setChat(""); setDelivery(""); setAuto(true); setPaid(false)
      key.current = newKey()
      onDone(out.orderId)
    } catch (e: any) {
      Alert.alert("Order not created", e.message)
    }
    setBusy(false)
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Card>
        <Field label="Paste the customer's chat" placeholder="Name, number, address, product code" value={chat} onChangeText={setChat} multiline />
        <Button title="Fill from chat" tone="plain" busy={reading} disabled={!chat.trim()} onPress={fill} />
      </Card>

      <Card>
        <Text style={styles.name}>Products</Text>
        {lines.map((l) => (
          <View key={l.variantId} style={styles.line}>
            {l.image ? <Image source={{ uri: l.image }} style={styles.thumb} /> : <View style={styles.thumb} />}
            <View style={{ flex: 1 }}>
              <Text style={styles.body} numberOfLines={2}>{l.name}</Text>
              <Text style={styles.muted}>{variantLabel(l)} · {money(l.price)}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="One less" onPress={() => setQuantity(l.variantId, l.quantity - 1)} style={styles.step}><Text style={styles.stepText}>−</Text></Pressable>
            <Text style={styles.name}>{l.quantity}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="One more" onPress={() => setQuantity(l.variantId, l.quantity + 1)} style={styles.step}><Text style={styles.stepText}>+</Text></Pressable>
          </View>
        ))}
        <Button title="+ Add product" tone="plain" onPress={() => { setQuery(""); setPicking("product") }} />
      </Card>

      <Card>
        <Field label="Customer name" value={address.name} onChangeText={(t) => setAddress((a) => ({ ...a, name: t }))} />
        <Field label="Phone" value={address.phone} keyboardType="phone-pad" onChangeText={(t) => setAddress((a) => ({ ...a, phone: t }))} />
        <Field label="Address" value={address.fullAddress} multiline onChangeText={(t) => setAddress((a) => ({ ...a, fullAddress: t }))} />
        <Button title={address.district ? `District: ${address.district}` : "Choose district"} tone="plain" onPress={() => { setQuery(""); setPicking("district") }} />
      </Card>

      <Card>
        <Text style={styles.name}>Came from</Text>
        <View style={styles.chips}>{CHANNELS.map(([v, label]) => <Chip key={v} title={label} on={channel === v} onPress={() => setChannel(v)} />)}</View>
        <Text style={styles.name}>Payment</Text>
        <View style={styles.chips}>{PAYMENTS.map(([v, label]) => <Chip key={v} title={label} on={payment === v} onPress={() => setPayment(v)} />)}</View>
        <View style={styles.chips}><Chip title={paid ? "✓ Already paid" : "Mark as already paid"} on={paid} onPress={() => setPaid((x) => !x)} /></View>
        <Field label="Delivery charge (৳)" value={delivery} keyboardType="number-pad" onChangeText={(t) => { setAuto(false); setDelivery(t) }} />
        <View style={styles.line}><Text style={styles.name}>Total</Text><Text style={styles.total}>{money(subtotal + (Number(delivery) || 0))}</Text></View>
      </Card>

      <Button title="Create order" busy={busy} disabled={reading} onPress={save} />

      <Modal visible={picking === "product"} animationType="slide" onRequestClose={() => setPicking("")}>
        {picking === "product" && <ProductPicker query={query} setQuery={setQuery} onClose={() => setPicking("")} onPick={(p, v) => { add(p, v); setPicking("") }} />}
      </Modal>
      <Modal visible={picking === "district"} animationType="slide" onRequestClose={() => setPicking("")}>
        <View style={styles.sheet}>
          <Field label="Search district" value={query} onChangeText={setQuery} />
          <ScrollView keyboardShouldPersistTaps="handled">
            {Object.entries(districts).flatMap(([division, list]) => list.map((d) => ({ d, division })))
              .filter((x) => x.d.toLowerCase().includes(query.toLowerCase()))
              .sort((a, b) => a.d.localeCompare(b.d))
              .map(({ d, division }) => (
                <Pressable key={d} accessibilityRole="button" style={styles.option} onPress={() => { setAddress((a) => ({ ...a, district: d, division, area: "" })); setAuto(true); setPicking("") }}>
                  <Text style={styles.body}>{d}</Text>
                </Pressable>
              ))}
          </ScrollView>
          <Button title="Close" tone="plain" onPress={() => setPicking("")} />
        </View>
      </Modal>
    </ScrollView>
  )
}

function ProductPicker({ query, setQuery, onPick, onClose }: { query: string; setQuery: (q: string) => void; onPick: (p: Product, v: Variant) => void; onClose: () => void }) {
  const list = useProducts(query)
  return (
    <View style={styles.sheet}>
      <Field label="Search products" placeholder="Name or code" value={query} onChangeText={setQuery} />
      {!!list.error && <Text style={{ color: colors.red }}>{list.error}</Text>}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
        {list.loading && <Text style={styles.muted}>Loading…</Text>}
        {!list.loading && !list.rows.length && <Text style={styles.muted}>No products found</Text>}
        {list.rows.map((p) => (
          <Card key={p.id}>
            <View style={styles.line}>
              {p.images[0] ? <Image source={{ uri: p.images[0] }} style={styles.thumb} /> : <View style={styles.thumb} />}
              <Text style={[styles.body, { flex: 1 }]}>{p.name}</Text>
            </View>
            <View style={styles.chips}>
              {p.variants.map((v) => <Chip key={v.id} title={`${variantLabel(v)} · ${money(v.price)} · ${v.stock ? `${v.stock} left` : "sold out"}`} on={false} onPress={() => (v.stock ? onPick(p, v) : Alert.alert("Sold out"))} />)}
            </View>
          </Card>
        ))}
      </ScrollView>
      <Button title="Close" tone="plain" onPress={onClose} />
    </View>
  )
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  name: { fontSize: 15, fontWeight: "700", color: colors.navy },
  body: { fontSize: 14, color: colors.navy },
  muted: { fontSize: 12, color: colors.muted },
  total: { fontSize: 18, fontWeight: "800", color: colors.navy },
  thumb: { width: 44, height: 44, borderRadius: 10, backgroundColor: colors.line },
  step: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  stepText: { fontSize: 20, color: colors.navy },
  sheet: { flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg },
  option: { minHeight: 48, justifyContent: "center", borderBottomWidth: 1, borderColor: colors.line },
})
