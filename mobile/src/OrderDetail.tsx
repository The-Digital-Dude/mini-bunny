import { useCallback, useEffect, useState } from "react"
import { Alert, Image, Linking, RefreshControl, ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { api } from "./api"
import type { ExchangeItem } from "./Exchange"
import { Button, Card, colors, Header, Icon, money, Problem, RoundButton, Sheet, Skeleton, STATUS, T, Tag, Track, useToast, when } from "./ui"

type Order = {
  id: string; orderNumber: string; createdAt: string; status: string; paymentMethod: string; paymentStatus: string
  name: string; phone: string; address: string; note: string | null; shippingCharge: number; total: number; cod: number; risk: string | null; calls: number; isExchange: boolean; canExchange: boolean; refundDue: number
  courier: { name: string; tracking: string; status: string } | null
  items: { id: string; productId: string; variantId: string; awaitingBack: boolean; name: string; size: string; color: string; quantity: number; price: number; image: string | null }[]
}

const FLOW = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"]

export default function OrderDetail({ id, admin, onBack, onCustomer, onOrder, onExchange }: { id: string; admin: boolean; onBack: () => void; onCustomer: (phone: string) => void; onOrder: (id: string) => void; onExchange: (orderId: string, items: ExchangeItem[]) => void }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState("")
  const [sheet, setSheet] = useState<"" | "courier" | "more">("")
  const toast = useToast()
  const bottom = useSafeAreaInsets().bottom

  const [linked, setLinked] = useState<{ id: string; orderNumber: string; label: string }[]>([])

  const load = useCallback(() => {
    setError("")
    if (admin) {
      api<{ parent: any; exchanges: any[] }>(`/api/admin/orders/${id}/exchange`)
        .then((r) => setLinked([...(r.parent ? [{ id: r.parent.id, orderNumber: r.parent.orderNumber, label: "Original order" }] : []), ...r.exchanges.map((e) => ({ id: e.id, orderNumber: e.orderNumber, label: "Exchange" }))]))
        .catch(() => {})
    }
    return api<Order>(`/api/app/orders/${id}`).then(setOrder).catch((e) => setError(e.message))
  }, [id, admin])
  useEffect(() => { load() }, [load])

  if (!order) {
    return (
      <View style={{ flex: 1 }}>
        <Header title="Order" onBack={onBack} />
        <View style={{ padding: 14 }}>{error ? <Problem text={error} onRetry={load} /> : <Skeleton height={120} rows={3} />}</View>
      </View>
    )
  }

  async function run(key: string, done: string, work: () => Promise<unknown>) {
    setBusy(key)
    setSheet("")
    try {
      await work()
      toast(done)
    } catch (e: any) {
      toast(e.message, true)
    }
    await load()
    setBusy("")
  }
  const confirm = (title: string, message: string, then: () => void) =>
    Alert.alert(title, message, [{ text: "No" }, { text: "Yes", onPress: then }])

  const move = (status: string) => run(status, `Marked as ${STATUS[status].toLowerCase()}`, () => api(`/api/admin/orders/${order.id}/status`, "PATCH", { status }))
  const ask = (status: string) =>
    confirm(`Mark as ${STATUS[status].toLowerCase()}?`, status === "CANCELLED" ? "The items go back into stock. The customer is not told." : "The customer may get a message.", () => move(status))

  const book = (courier: "steadfast" | "carrybee") => {
    const name = courier === "steadfast" ? "Steadfast" : "Carrybee"
    const warning = order.risk === "HIGH" ? "WARNING: past parcels to this number mostly failed.\n\n" : ""
    confirm(`Book a real parcel with ${name}?`, `${warning}${order.name}, ${order.phone}\n${order.address}\nCollect ${money(order.cod)}`, () =>
      run("book", `Booked with ${name}`, () => api(`/api/courier/${courier}`, "POST", { orderId: order.id })))
  }

  const at = FLOW.indexOf(order.status)
  const next = at >= 0 && at < FLOW.length - 1 ? FLOW[at + 1] : null
  const open = at >= 0 && at < 4
  // staff may move an open order forward; the server enforces the same rule
  const canAdvance = !!next && (admin || open)
  const canBook = !order.courier && open
  const digits = order.phone.replace(/\D/g, "").replace(/^88/, "")

  // the one thing to do next
  const primary =
    order.status === "PENDING" ? <Button title="Confirm order" icon="check" style={{ flex: 1 }} busy={busy === "CONFIRMED"} disabled={!!busy} onPress={() => move("CONFIRMED")} />
    : canBook ? <Button title="Book courier" icon="truck" style={{ flex: 1 }} busy={busy === "book"} disabled={!!busy} onPress={() => setSheet("courier")} />
    : canAdvance ? <Button title={`Mark as ${STATUS[next!].toLowerCase()}`} style={{ flex: 1 }} busy={busy === next} disabled={!!busy} onPress={() => ask(next!)} />
    : null

  return (
    <View style={{ flex: 1 }}>
      <Header title={order.orderNumber} sub={when(order.createdAt)} onBack={onBack}
        action={canAdvance || (admin && open) ? <RoundButton icon="more-vertical" label="More actions" onPress={() => setSheet("more")} /> : undefined} />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        <Card><Track status={order.status} labels />{order.status !== "PENDING" && <T size={13} color={colors.muted}>Now: {STATUS[order.status] ?? order.status}</T>}</Card>

        <Card>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <T w="bold" size={17} style={{ flex: 1 }}>{order.name}</T>
            {admin && <T w="bold" size={13} color={colors.blue} onPress={() => onCustomer(order.phone)}>History</T>}
          </View>
          <T selectable>{order.phone}</T>
          <T selectable size={13} color={colors.muted}>{order.address}</T>
          {!!order.note && <T size={13} color={colors.muted}>Note: {order.note}</T>}
          {order.calls > 0 && <Tag tone="new" text={`Called ${order.calls} ${order.calls === 1 ? "time" : "times"}, no answer`} />}
          <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
            <Button title="Call" icon="phone" tone="soft" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${order.phone}`)} />
            <Button title="Chat" icon="message-circle" tone="soft" style={{ flex: 1 }} onPress={() => Linking.openURL(`https://wa.me/88${digits}`)} />
            <Button title="Map" icon="map-pin" tone="soft" style={{ flex: 1 }} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`)} />
          </View>
        </Card>

        <Card>
          {order.items.map((i) => (
            <View key={i.id} style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
              <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: colors.fur, overflow: "hidden" }}>{i.image && <Image source={{ uri: i.image }} style={{ width: 52, height: 52 }} />}</View>
              <View style={{ flex: 1 }}>
                <T w="bold">{i.name}</T>
                <T size={13} color={colors.muted}>{[i.size, i.color].filter((x) => x && x !== "Default" && x !== "One Size").join(", ")} {i.quantity} × {money(i.price)}</T>
              </View>
              <T w="display">{money(i.price * i.quantity)}</T>
            </View>
          ))}
          <Line label="Delivery" value={money(order.shippingCharge)} />
          <Line label="Total" value={money(order.total)} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><T w="bold">Collect from customer</T><T w="display" size={22}>{money(order.cod)}</T></View>
        </Card>

        {admin && order.canExchange && <Button title="Exchange items" icon="repeat" tone="plain" onPress={() => onExchange(order.id, order.items)} />}
        {linked.map((l) => <Button key={l.id} title={`${l.label}: ${l.orderNumber}`} icon="link" tone="soft" onPress={() => onOrder(l.id)} />)}
        {admin && order.isExchange && order.status !== "CANCELLED" && (order.items.some((i) => i.awaitingBack) || order.refundDue > 0) && (
          <Card>
            <T w="bold">Exchange follow-up</T>
            {order.items.filter((i) => i.awaitingBack).map((i) => (
              <Button key={i.id} title={`Old item for ${i.name} is back`} tone="plain" disabled={!!busy} onPress={() =>
                Alert.alert("Old item received", "Can it be sold again?", [
                  { text: "Cancel" },
                  { text: "Damaged", onPress: () => run("back", "Noted as damaged", () => api(`/api/admin/orders/${order.id}/exchange`, "PATCH", { action: "received", itemId: i.id, resellable: false })) },
                  { text: "Yes, restock", onPress: () => run("back", "Back in stock", () => api(`/api/admin/orders/${order.id}/exchange`, "PATCH", { action: "received", itemId: i.id, resellable: true })) },
                ])} />
            ))}
            {order.refundDue > 0 && ["BKASH", "NAGAD", "CASH"].map((method) => (
              <Button key={method} title={`Paid back ${money(order.refundDue)} by ${method === "BKASH" ? "bKash" : method === "NAGAD" ? "Nagad" : "cash"}`} tone="plain" disabled={!!busy} onPress={() =>
                confirm("Refund paid?", "Send the money first.", () => run("refund", "Refund recorded", () => api(`/api/admin/orders/${order.id}/exchange`, "PATCH", { action: "refund_paid", method })))} />
            ))}
          </Card>
        )}

        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Icon name="truck" />
          <View style={{ flex: 1 }}>
            <T w="bold">{order.courier ? order.courier.name : "Courier"}</T>
            <T selectable size={13} color={colors.muted}>{order.courier ? `${order.courier.tracking}, ${order.courier.status.replace(/_/g, " ").toLowerCase()}` : order.status === "PENDING" ? "Book after confirming" : "Not booked"}</T>
          </View>
          {order.risk === "HIGH" && <Tag tone="bad" text="Many returns" />}
        </Card>
      </ScrollView>

      {(primary || (admin && order.status === "PENDING")) && (
        <View style={{ flexDirection: "row", gap: 10, padding: 14, paddingBottom: bottom + 12, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.line }}>
          {admin && order.status === "PENDING" && <Button title="No answer" tone="plain" busy={busy === "call"} disabled={!!busy} onPress={() => run("call", "Noted: no answer", () => api(`/api/admin/orders/${order.id}/call-attempt`, "POST"))} />}
          {primary}
        </View>
      )}

      <Sheet visible={sheet === "courier"} onClose={() => setSheet("")} title="Book courier">
        <Button title="Steadfast" icon="truck" tone="plain" onPress={() => book("steadfast")} />
        <Button title="Carrybee" icon="truck" tone="plain" onPress={() => book("carrybee")} />
        {canAdvance && <Button title={`Skip for now, mark as ${STATUS[next!].toLowerCase()}`} tone="soft" onPress={() => ask(next!)} />}
      </Sheet>
      <Sheet visible={sheet === "more"} onClose={() => setSheet("")} title="More actions">
        {canAdvance && <Button title={`Mark as ${STATUS[next!].toLowerCase()}`} tone="plain" onPress={() => ask(next!)} />}
        {admin && open && <Button title={order.isExchange ? "Cancel exchange" : "Cancel order"} icon="x-circle" tone="danger" onPress={() => { setSheet(""); ask("CANCELLED") }} />}
      </Sheet>
    </View>
  )
}

const Line = ({ label, value }: { label: string; value: string }) => (
  <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T size={13} color={colors.muted}>{label}</T><T>{value}</T></View>
)
