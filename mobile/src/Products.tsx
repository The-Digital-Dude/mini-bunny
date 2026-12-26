import { useState } from "react"
import { FlatList, Image, Pressable, RefreshControl, ScrollView, View } from "react-native"
import { useProducts } from "./useList"
import { Chip, colors, Empty, Header, Icon, money, Problem, RoundButton, Search, Skeleton, T, Tag } from "./ui"

const VIEWS: [string, string, string][] = [["", "all", "All"], ["low", "low", "Low stock"], ["out", "out", "Sold out"], ["hidden", "hidden", "Hidden"]]

export default function Products({ view, setView, reload, onOpen, onNew }: { view: string; setView: (v: string) => void; reload: number; onOpen: (id: string) => void; onNew: () => void }) {
  const [query, setQuery] = useState("")
  const list = useProducts(query, view, reload)
  const counts: Record<string, number> | undefined = list.first?.counts

  return (
    <View style={{ flex: 1 }}>
      <Header title="Products" sub={counts ? `${counts.all} in your shop` : undefined} action={<RoundButton icon="plus" label="Add product" onPress={onNew} />} />
      <View style={{ paddingHorizontal: 14, paddingTop: 12, gap: 10 }}>
        <Search value={query} onChange={setQuery} placeholder="Name or code" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
          {VIEWS.map(([v, k, label]) => <Chip key={k} title={v && counts ? `${label} ${counts[k]}` : label} on={view === v} onPress={() => setView(v)} />)}
        </ScrollView>
        {!!list.error && <Problem text={list.error} onRetry={list.refresh} />}
      </View>
      <FlatList
        data={list.rows}
        numColumns={2}
        keyExtractor={(p) => p.id}
        columnWrapperStyle={{ gap: 10 }}
        contentContainerStyle={{ padding: 14, paddingTop: 6, gap: 10 }}
        refreshControl={<RefreshControl refreshing={list.loading && list.rows.length > 0} onRefresh={list.refresh} />}
        onEndReached={list.next}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={list.loading ? <Skeleton rows={3} height={150} /> : list.error ? undefined : <Empty icon="tag" text="No products here" />}
        renderItem={({ item: p }) => {
          const stock = p.variants.reduce((s, v) => s + v.stock, 0)
          return (
            // half width, so a lone last item does not stretch
            <Pressable accessibilityRole="button" onPress={() => onOpen(p.id)} style={({ pressed }) => [{ width: "48.5%", backgroundColor: colors.card, borderRadius: 18, padding: 10, gap: 4 }, pressed && { opacity: 0.6 }]}>
              <View style={{ aspectRatio: 1.15, borderRadius: 12, backgroundColor: colors.fur, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                {p.images[0] ? <Image source={{ uri: p.images[0] }} style={{ width: "100%", height: "100%" }} /> : <Icon name="image" color={colors.muted} />}
              </View>
              <T w="bold" size={14} numberOfLines={1}>{p.name}</T>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <T w="display">{money(p.price)}</T>
                <Tag tone={!p.isActive ? "ok" : stock === 0 ? "bad" : stock <= 5 ? "new" : "done"} text={!p.isActive ? "Hidden" : stock ? `${stock} left` : "Sold out"} />
              </View>
            </Pressable>
          )
        }}
      />
    </View>
  )
}
