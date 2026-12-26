import { useEffect, useRef, useState } from "react"
import { AppState, FlatList, Image, Linking, Pressable, RefreshControl, ScrollView, View } from "react-native"
import { api } from "./api"
import { usePaged } from "./useList"
import { Button, Card, Chip, colors, day, Empty, Header, Icon, money, Problem, Search, Skeleton, STATUS, statusTone, T, Tag, time, Track, useToast } from "./ui"

export type OrderFilter = { status?: string; view?: "book" | "held" }
type Row = { id: string; orderNumber: string; createdAt: string; status: string; total: number; name: string; phone: string; address: string; district: string | null; paymentMethod: string; items: { name: string; quantity: number; size: string; color: string; image: string | null }[] }

const PAY: Record<string, string> = { COD: "cash on delivery", BKASH: "bKash", NAGAD: "Nagad", CASH: "cash", CARD: "card" }

const FILTERS: [string, OrderFilter][] = [
  ["All", {}], ["To confirm", { status: "PENDING" }], ["To book", { view: "book" }], ["With courier", { status: "SHIPPED" }],
  ["On hold", { view: "held" }], ["Delivered", { status: "DELIVERED" }], ["Returned", { status: "RETURNED" }], ["Cancelled", { status: "CANCELLED" }],
]

export default function Orders({ filter, setFilter, reload, onOpen }: { filter: OrderFilter; setFilter: (f: OrderFilter) => void; reload: number; onOpen: (id: string) => void }) {
  const [query, setQuery] = useState("")
  const list = usePaged<Row>(`/api/app/orders?status=${filter.status ?? ""}&view=${filter.view ?? ""}&q=${encodeURIComponent(query)}`, "orders", reload, query ? 400 : 0)

  const toast = useToast()
  // confirmed on screen, not yet sent: the few seconds in which Undo still works
  const [sent, setSent] = useState<string[]>([])
  const waiting = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const commit = async (id: string) => {
    if (!waiting.current.has(id)) return
    clearTimeout(waiting.current.get(id))
    waiting.current.delete(id)
    try {
      await api(`/api/admin/orders/${id}/status`, "PATCH", { status: "CONFIRMED" })
      await list.refresh()
    } catch (e: any) {
      toast(e.message, true)
    }
    setSent((all) => all.filter((x) => x !== id))
  }
  // leaving the app sends whatever is still waiting
  const flush = useRef(() => {})
  flush.current = () => { for (const id of [...waiting.current.keys()]) commit(id) }
  useEffect(() => {
    const app = AppState.addEventListener("change", (s) => { if (s !== "active") flush.current() })
    return () => app.remove()
  }, [])

  const confirmNow = (o: Row) => {
    setSent((all) => [...all, o.id])
    waiting.current.set(o.id, setTimeout(() => commit(o.id), 5000))
    toast(`${o.orderNumber} confirmed`, false, () => {
      clearTimeout(waiting.current.get(o.id))
      waiting.current.delete(o.id)
      setSent((all) => all.filter((x) => x !== o.id))
    })
  }

  return (
    <View style={{ flex: 1 }}>
      <Header title="Orders" />
      <View style={{ paddingHorizontal: 14, paddingTop: 12, gap: 10 }}>
        <Search value={query} onChange={setQuery} placeholder="Name, phone or order number" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
          {FILTERS.map(([label, f]) => <Chip key={label} title={label} on={(filter.status ?? "") === (f.status ?? "") && filter.view === f.view} onPress={() => setFilter(f)} />)}
        </ScrollView>
        {!!list.error && <Problem text={list.error} onRetry={list.refresh} />}
      </View>
      <FlatList
        data={list.rows.filter((o) => !(filter.status === "PENDING" && sent.includes(o.id)))}
        extraData={sent}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 14, paddingTop: 6, gap: 10 }}
        refreshControl={<RefreshControl refreshing={list.loading && list.rows.length > 0} onRefresh={list.refresh} />}
        onEndReached={list.next}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={list.loading ? <Skeleton /> : list.error ? undefined : <Empty icon="package" text="No orders here" />}
        renderItem={({ item: o, index }) => {
          const status = sent.includes(o.id) ? "CONFIRMED" : o.status
          return (
          <View style={{ gap: 8 }}>
            {(index === 0 || day(o.createdAt) !== day(list.rows[index - 1].createdAt)) && <T w="head" size={14} color={colors.muted}>{day(o.createdAt)}</T>}
            <Card style={{ gap: 10 }}>
              <Pressable accessibilityRole="button" onPress={() => onOpen(o.id)} style={({ pressed }) => [{ gap: 10 }, pressed && { opacity: 0.6 }]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <T w="bold" size={17} numberOfLines={1}>{o.name || "Guest"}</T>
                    <T size={13} color={colors.muted}>{o.orderNumber}, {time(o.createdAt)}, {PAY[o.paymentMethod] ?? o.paymentMethod}</T>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 4 }}>
                    <T w="display" size={19}>{money(o.total)}</T>
                    <View style={{ alignSelf: "flex-end" }}><Tag text={STATUS[status] ?? status} tone={statusTone(status)} /></View>
                  </View>
                </View>
                <T size={13} numberOfLines={2}>{[o.address, o.district].filter(Boolean).join(", ")}{"\n"}{o.phone}</T>
                {o.items.slice(0, 3).map((i, n) => (
                  <View key={n} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <View style={{ width: 40, height: 40, borderRadius: 11, backgroundColor: colors.fur, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                      {i.image ? <Image source={{ uri: i.image }} style={{ width: 40, height: 40 }} /> : <Icon name="package" size={18} color={colors.muted} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <T size={14} numberOfLines={1}>{i.name}</T>
                      <T size={12} color={colors.muted}>{[i.size, i.color].filter((x) => x && x !== "Default" && x !== "One Size").concat(`× ${i.quantity}`).join(", ")}</T>
                    </View>
                  </View>
                ))}
                {o.items.length > 3 && <T size={13} color={colors.muted}>and {o.items.length - 3} more</T>}
                <Track status={status} />
              </Pressable>
              {status === "PENDING" && (
                <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
                  <Button title="Call" icon="phone" tone="plain" style={{ width: 108 }} onPress={() => Linking.openURL(`tel:${o.phone}`)} />
                  <Button title="Confirm" icon="check" style={{ flex: 1 }} onPress={() => confirmNow(o)} />
                </View>
              )}
            </Card>
          </View>
          )
        }}
      />
    </View>
  )
}
