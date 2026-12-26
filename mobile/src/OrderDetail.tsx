import { useCallback, useEffect, useState } from "react"
import { Alert, Image, Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { api } from "./api"
import { Button, Card, colors, money, STATUS, when } from "./ui"

type Order = {
  id: string; orderNumber: string; createdAt: string; status: string
  name: string; phone: string; address: string; note: string | null; shippingCharge: number; total: number; cod: number; risk: string | null
  courier: { name: string; tracking: string; status: string } | null
  items: { id: string; name: string; size: string; color: string; quantity: number; price: number; image: string | null }[]
}

const FLOW = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"]

export default function OrderDetail({ id, admin }: { id: string; admin: boolean }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState("")

  const load = useCallback(() => {
    setError("")
    return api<Order>(`/api/app/orders/${id}`).then(setOrder).catch((e) => setError(e.message))
  }, [id])
  useEffect(() => { load() }, [load])

  if (!order) {
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <Text style={{ color: error ? colors.red : colors.muted }}>{error || "Loading…"}</Text>
        {!!error && <Button title="Try again" tone="plain" onPress={load} />}
      </View>
    )
  }

  async function run(key: string, work: () => Promise<unknown>) {
    setBusy(key)
    try {
      await work()
    } catch (e: any) {
      Alert.alert("Not done", e.message)
    }
    await load()
    setBusy("")
  }
  const confirm = (title: string, message: string, then: () => void) =>
    Alert.alert(title, message, [{ text: "No" }, { text: "Yes", onPress: then }])

  const setStatus = (status: string) =>
    confirm(`Mark as ${STATUS[status]}?`, status === "CANCELLED" ? "The items go back into stock. The customer is not told." : "The customer may get a message.", () =>
      run(status, () => api(`/api/admin/orders/${order.id}/status`, "PATCH", { status })))

  const book = (courier: "steadfast" | "carrybee") => {
    const name = courier === "steadfast" ? "Steadfast" : "Carrybee"
    const warning = order.risk === "HIGH" ? "WARNING: past parcels to this number mostly failed.\n\n" : ""
    confirm(`Book a real parcel with ${name}?`, `${warning}${order.name}, ${order.phone}\n${order.address}\nCollect ${money(order.cod)}`, () =>
      run(courier, () => api(`/api/courier/${courier}`, "POST", { orderId: order.id })))
  }

  const at = FLOW.indexOf(order.status)
  const next = at >= 0 && at < FLOW.length - 1 ? FLOW[at + 1] : null
  const open = at >= 0 && at < 4
  // staff may move an open order forward; the server enforces the same rule
  const canAdvance = !!next && (admin || at < 5)
  const canBook = !order.courier && !["CANCELLED", "DELIVERED", "RETURNED", "PARTIALLY_DELIVERED"].includes(order.status)
  const whatsapp = `https://wa.me/88${order.phone.replace(/\D/g, "").replace(/^88/, "")}`

  return (
    <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <Card>
        <View style={styles.line}><Text style={styles.title}>{order.orderNumber}</Text><Text style={styles.status}>{STATUS[order.status] ?? order.status}</Text></View>
        <Text style={styles.muted}>{when(order.createdAt)}</Text>
      </Card>

      <Card>
        <Text style={styles.name}>{order.name}</Text>
        <Text selectable style={styles.body}>{order.phone}</Text>
        <Text selectable style={styles.muted}>{order.address}</Text>
        {!!order.note && <Text style={styles.muted}>Note: {order.note}</Text>}
        {order.risk === "HIGH" && <Text style={{ color: colors.red, fontWeight: "700" }}>Past parcels to this number mostly failed.</Text>}
        <View style={styles.line}>
          <View style={{ flex: 1 }}><Button title="Call" tone="plain" onPress={() => Linking.openURL(`tel:${order.phone}`)} /></View>
          <View style={{ flex: 1 }}><Button title="WhatsApp" tone="plain" onPress={() => Linking.openURL(whatsapp)} /></View>
        </View>
      </Card>

      <Card>
        {order.items.map((i) => (
          <View key={i.id} style={styles.line}>
            {i.image ? <Image source={{ uri: i.image }} style={styles.thumb} /> : <View style={styles.thumb} />}
            <View style={{ flex: 1 }}>
              <Text style={styles.body}>{i.name}</Text>
              <Text style={styles.muted}>{[i.size, i.color].filter((x) => x && x !== "Default" && x !== "One Size").join(" / ")} {i.quantity} × {money(i.price)}</Text>
            </View>
            <Text style={styles.name}>{money(i.price * i.quantity)}</Text>
          </View>
        ))}
        <View style={styles.line}><Text style={styles.muted}>Delivery</Text><Text style={styles.body}>{money(order.shippingCharge)}</Text></View>
        <View style={styles.line}><Text style={styles.name}>Total</Text><Text style={styles.title}>{money(order.total)}</Text></View>
        <View style={styles.line}><Text style={styles.muted}>To collect on delivery</Text><Text style={styles.body}>{money(order.cod)}</Text></View>
      </Card>

      <Card>
        <Text style={styles.name}>Courier</Text>
        {order.courier ? (
          <Text selectable style={styles.body}>{order.courier.name} · {order.courier.tracking} · {order.courier.status.replace(/_/g, " ")}</Text>
        ) : canBook ? (
          <>
            <Button title="Book with Steadfast" tone="plain" busy={busy === "steadfast"} disabled={!!busy} onPress={() => book("steadfast")} />
            <Button title="Book with Carrybee" tone="plain" busy={busy === "carrybee"} disabled={!!busy} onPress={() => book("carrybee")} />
          </>
        ) : (
          <Text style={styles.muted}>Not booked</Text>
        )}
      </Card>

      {canAdvance && <Button title={`Mark as ${STATUS[next!]}`} busy={busy === next} disabled={!!busy} onPress={() => setStatus(next!)} />}
      {admin && open && <Button title="Cancel order" tone="danger" busy={busy === "CANCELLED"} disabled={!!busy} onPress={() => setStatus("CANCELLED")} />}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  title: { fontSize: 18, fontWeight: "800", color: colors.navy },
  status: { fontWeight: "700", color: colors.blue },
  name: { fontSize: 15, fontWeight: "700", color: colors.navy },
  body: { fontSize: 14, color: colors.navy },
  muted: { fontSize: 13, color: colors.muted },
  thumb: { width: 48, height: 48, borderRadius: 10, backgroundColor: colors.line },
})
