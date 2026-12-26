import { useCallback, useEffect, useRef, useState } from "react"
import { FlatList, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { api } from "./api"
import { colors, money, STATUS, when } from "./ui"

type Row = { id: string; orderNumber: string; createdAt: string; status: string; total: number; name: string; phone: string; items: { name: string; quantity: number; image: string | null }[] }

const FILTERS = ["", "PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"]

export default function Orders({ onOpen, reload }: { onOpen: (id: string) => void; reload: number }) {
  const [rows, setRows] = useState<Row[]>([])
  const [status, setStatus] = useState("")
  const [query, setQuery] = useState("")
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const page = useRef(1)
  const latest = useRef(0)

  const load = useCallback(async (next = 1) => {
    const mine = ++latest.current
    setLoading(true)
    setError("")
    try {
      const out = await api<{ orders: Row[]; more: boolean }>(`/api/app/orders?page=${next}&status=${status}&q=${encodeURIComponent(query)}`)
      // a slower, older search must not overwrite a newer one
      if (mine !== latest.current) return
      page.current = next
      setMore(out.more)
      setRows((old) => (next === 1 ? out.orders : [...old, ...out.orders.filter((o) => !old.some((x) => x.id === o.id))]))
    } catch (e: any) {
      if (mine === latest.current) setError(e.message)
    } finally {
      if (mine === latest.current) setLoading(false)
    }
  }, [status, query])

  useEffect(() => {
    const t = setTimeout(() => load(1), query ? 400 : 0)
    return () => clearTimeout(t)
  }, [load, query, reload])

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 14, gap: 10, paddingBottom: 8 }}>
        <TextInput style={styles.search} accessibilityLabel="Search orders" placeholder="Order number, name or phone" placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {FILTERS.map((f) => (
            <Pressable key={f || "all"} accessibilityRole="button" onPress={() => setStatus(f)} style={[styles.chip, status === f && styles.chipOn]}>
              <Text style={{ color: status === f ? "#fff" : colors.navy, fontWeight: "600" }}>{f ? STATUS[f] : "All"}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {!!error && <Text style={{ color: colors.red }}>{error}. Pull down to try again.</Text>}
      </View>
      <FlatList
        data={rows}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 14, paddingTop: 4, gap: 10 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => load(1)} />}
        onEndReached={() => { if (more && !loading) load(page.current + 1) }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={loading ? undefined : <Text style={{ textAlign: "center", color: colors.muted, marginTop: 40 }}>No orders found</Text>}
        renderItem={({ item: o }) => (
          <Pressable accessibilityRole="button" onPress={() => onOpen(o.id)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
            {o.items[0]?.image ? <Image source={{ uri: o.items[0].image }} style={styles.thumb} /> : <View style={styles.thumb} />}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.name} numberOfLines={1}>{o.name || "Guest"}</Text>
              <Text style={styles.muted} numberOfLines={1}>{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</Text>
              <Text style={styles.muted}>{o.orderNumber} · {when(o.createdAt)}</Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              <Text style={styles.total}>{money(o.total)}</Text>
              <Text style={styles.status}>{STATUS[o.status] ?? o.status}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  search: { minHeight: 46, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 14, backgroundColor: colors.card, color: colors.navy },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, justifyContent: "center" },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  row: { flexDirection: "row", gap: 10, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 12 },
  thumb: { width: 52, height: 52, borderRadius: 10, backgroundColor: colors.line },
  name: { fontSize: 15, fontWeight: "700", color: colors.navy },
  muted: { fontSize: 12, color: colors.muted },
  total: { fontWeight: "800", color: colors.navy },
  status: { fontSize: 11, fontWeight: "700", color: colors.blue },
})
