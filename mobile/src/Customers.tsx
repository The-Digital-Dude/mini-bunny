import { useState } from "react"
import { FlatList, Pressable, RefreshControl, View } from "react-native"
import { usePaged } from "./useList"
import { Card, colors, day, Empty, Header, Icon, Problem, Search, Skeleton, T } from "./ui"

type Row = { id: string; phone: string; name: string; district: string | null; orders: number; last: string }

export default function Customers({ onBack, onOpen }: { onBack: () => void; onOpen: (phone: string) => void }) {
  const [query, setQuery] = useState("")
  const list = usePaged<Row>(`/api/app/customers?q=${encodeURIComponent(query)}`, "customers", 0, query ? 400 : 0)

  return (
    <View style={{ flex: 1 }}>
      <Header title="Customers" onBack={onBack} />
      <View style={{ paddingHorizontal: 14, paddingTop: 12, gap: 10 }}>
        <Search value={query} onChange={setQuery} placeholder="Name or phone" />
        {!!list.error && <Problem text={list.error} onRetry={list.refresh} />}
      </View>
      <FlatList
        data={list.rows}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ padding: 14, gap: 10 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={list.refresh} />}
        onEndReached={list.next}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={list.loading ? <Skeleton /> : list.error ? undefined : <Empty icon="users" text="No customers found" />}
        renderItem={({ item: c }) => (
          <Pressable accessibilityRole="button" onPress={() => onOpen(c.phone)} style={({ pressed }) => pressed && { opacity: 0.6 }}>
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: colors.softBlue, alignItems: "center", justifyContent: "center" }}><T w="display" size={18} color={colors.navy}>{(c.name || "?").trim().charAt(0).toUpperCase()}</T></View>
              <View style={{ flex: 1 }}>
                <T w="bold" numberOfLines={1}>{c.name || c.phone}</T>
                <T size={13} color={colors.muted}>{c.phone}{c.district ? `, ${c.district}` : ""}</T>
                <T size={13} color={colors.muted}>{c.orders} {c.orders === 1 ? "order" : "orders"}, last {day(c.last).toLowerCase()}</T>
              </View>
              <Icon name="chevron-right" color={colors.muted} />
            </Card>
          </Pressable>
        )}
      />
    </View>
  )
}
