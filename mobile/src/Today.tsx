import { useCallback, useEffect, useState } from "react"
import { Pressable, RefreshControl, ScrollView, View } from "react-native"
import { api } from "./api"
import HomeCards, { type Cards } from "./HomeCards"
import type { OrderFilter } from "./Orders"
import { Card, colors, day, Header, Icon, IconName, money, Problem, RoundButton, Skeleton, T, Tag, time, todayLong, Track } from "./ui"

type Data = { toConfirm: number; oldest: string | null; toBook: number; held: number; onRoad: number; sales?: number; orders?: number; lowStock?: number; unread?: number; inbox?: number; week?: { date: string; total: number }[]; cards?: Cards }

export default function Today({ admin, reload, onOrders, onStock, onAlerts, onNewOrder, onNewProduct, onInbox, onMoney, onProducts, onStockRoom, onProduct, onCarts }: { onCarts: () => void; admin: boolean; reload: number; onOrders: (f: OrderFilter) => void; onStock: () => void; onAlerts: () => void; onNewOrder: () => void; onNewProduct: () => void; onInbox: () => void; onMoney: (tab: "sales" | "cod" | "dues") => void; onProducts: () => void; onStockRoom: () => void; onProduct: (id: string) => void }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setError("")
    try { setData(await api<Data>("/api/app/today")) } catch (e: any) { setError(e.message) }
  }, [])
  useEffect(() => { load() }, [load, reload])

  const todo = (n: number, color: string, title: string, sub: string, onPress: () => void) => n > 0 && (
    <Pressable key={title} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderTopWidth: 1, borderColor: colors.line }, pressed && { opacity: 0.5 }]}>
      <T w="display" size={24} color={color} style={{ width: 48, textAlign: "center" }}>{n}</T>
      <View style={{ flex: 1 }}><T w="bold">{title}</T><T size={13} color={colors.muted}>{sub}</T></View>
      <Icon name="chevron-right" />
    </Pressable>
  )
  const nothing = data && !data.toConfirm && !data.toBook && !data.held && !data.lowStock && !data.inbox

  const quick: [IconName, string, () => void][] = [
    ["plus", "New order", onNewOrder], ["camera", "Add product", onNewProduct], ["truck", "Book courier", () => onOrders({ view: "book" })], ["tag", "Low stock", onStock],
  ]
  // the one thing to start with
  const job = !data ? null
    : data.toConfirm ? { title: `${data.toConfirm} ${data.toConfirm === 1 ? "order" : "orders"} to confirm`, sub: data.oldest ? `Call them. Oldest from ${day(data.oldest).toLowerCase()}, ${time(data.oldest)}` : "Call and confirm", go: () => onOrders({ status: "PENDING" }) }
    : data.toBook ? { title: `${data.toBook} to book with a courier`, sub: "Confirmed and waiting", go: () => onOrders({ view: "book" }) }
    : null
  const best = Math.max(1, ...(data?.week ?? []).map((d) => d.total))

  return (
    <View style={{ flex: 1 }}>
      <Header title="Today" sub={todayLong()} action={admin ? <RoundButton icon="bell" label="Alerts" dot={!!data?.unread} onPress={onAlerts} /> : undefined} />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} refreshControl={<RefreshControl refreshing={busy} onRefresh={async () => { setBusy(true); await load(); setBusy(false) }} />}>
        {!!error && <Problem text={error} onRetry={load} />}
        {!data ? !error && <Skeleton rows={3} height={120} /> : (
          <>
            {data.sales !== undefined && (
              <Card>
                <T size={13} color={colors.muted}>Sold today</T>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <T w="display" size={34}>{money(data.sales)}</T>
                  <Tag tone="done" text={`${data.orders} ${data.orders === 1 ? "order" : "orders"}`} />
                </View>
              </Card>
            )}
            {admin && (
              <View style={{ flexDirection: "row" }}>
                {quick.map(([icon, label, go]) => (
                  <Pressable key={label} accessibilityRole="button" onPress={go} style={({ pressed }) => [{ flex: 1, alignItems: "center", gap: 7 }, pressed && { opacity: 0.5 }]}>
                    <View style={{ width: 56, height: 56, borderRadius: 19, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", boxShadow: "0px 8px 16px -10px rgba(13,59,102,0.4)" }}><Icon name={icon} color={colors.navy} /></View>
                    <T w="medium" size={12}>{label}</T>
                  </Pressable>
                ))}
              </View>
            )}
            {job && (
              <Pressable accessibilityRole="button" onPress={job.go} style={({ pressed }) => [{ backgroundColor: colors.blue, borderRadius: 22, padding: 18, flexDirection: "row", alignItems: "center", gap: 12 }, pressed && { opacity: 0.7 }]}>
                <View style={{ flex: 1 }}><T w="display" size={24} color="#fff">{job.title}</T><T color="#fff">{job.sub}</T></View>
                <Icon name="arrow-right" color="#fff" size={26} />
              </Pressable>
            )}
            <Card style={{ gap: 0 }}>
              <T w="bold" style={{ paddingBottom: 6 }}>Needs you</T>
              {todo(data.toBook, colors.blue, "Book a courier", "Confirmed, not booked", () => onOrders({ view: "book" }))}
              {todo(data.held, colors.red, "Courier holding parcels", "Call the customer", () => onOrders({ view: "held" }))}
              {todo(data.inbox ?? 0, colors.pink, "Waiting in the inbox", "Messages, questions, reviews, returns", onInbox)}
              {todo(data.lowStock ?? 0, colors.ink, "Sizes low or sold out", "Restock or hide", onStock)}
              {nothing && <View style={{ flexDirection: "row", gap: 10, paddingTop: 8 }}><Icon name="check-circle" color={colors.green} /><T color={colors.muted}>Nothing waiting. All caught up.</T></View>}
            </Card>
            {data.week && (
              <Card>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T w="bold">This week</T><T w="display">{money(data.week.reduce((s, d) => s + d.total, 0))}</T></View>
                <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, height: 108 }}>
                  {data.week.map((d, i) => (
                    <View key={d.date} accessibilityLabel={`${day(d.date)}: ${money(d.total)}`} style={{ flex: 1, alignItems: "center", gap: 5 }}>
                      <View style={{ width: "100%", height: Math.max(4, (d.total / best) * 82), borderRadius: 6, backgroundColor: i === 6 ? colors.blue : colors.softBlue }} />
                      <T size={11} color={colors.muted}>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(new Date(d.date).getTime() + 6 * 3600_000).getUTCDay()]}</T>
                    </View>
                  ))}
                </View>
              </Card>
            )}
            {data.cards && <HomeCards onCarts={onCarts} cards={data.cards} onMoney={onMoney} onProducts={onProducts} onStockRoom={onStockRoom} onProduct={onProduct} onReturns={() => onOrders({ status: "RETURNED" })} />}
            <Pressable accessibilityRole="button" onPress={() => onOrders({ status: "SHIPPED" })}>
              <Card>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T w="bold">On the road</T><T w="display">{data.onRoad} {data.onRoad === 1 ? "parcel" : "parcels"}</T></View>
                <Track status="SHIPPED" labels />
              </Card>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  )
}
