import { useState } from "react"
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native"
import { useProducts } from "./useList"
import { Button, colors, Field, money } from "./ui"

export default function Products({ onOpen, onNew, reload }: { onOpen: (id: string) => void; onNew: () => void; reload: number }) {
  const [query, setQuery] = useState("")
  const list = useProducts(query, reload)

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 14, gap: 10, paddingBottom: 8 }}>
        <Field label="Search products" placeholder="Name or code" value={query} onChangeText={setQuery} />
        <Button title="+ Add product" onPress={onNew} />
        {!!list.error && <Text style={{ color: colors.red }}>{list.error}. Pull down to try again.</Text>}
      </View>
      <FlatList
        data={list.rows}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 14, paddingTop: 4, gap: 10 }}
        refreshControl={<RefreshControl refreshing={list.loading} onRefresh={list.refresh} />}
        onEndReached={list.next}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={list.loading ? undefined : <Text style={styles.empty}>No products found</Text>}
        renderItem={({ item: p }) => {
          const stock = p.variants.reduce((s, v) => s + v.stock, 0)
          return (
            <Pressable accessibilityRole="button" onPress={() => onOpen(p.id)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
              {p.images[0] ? <Image source={{ uri: p.images[0] }} style={styles.thumb} /> : <View style={styles.thumb} />}
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.name} numberOfLines={2}>{p.name}</Text>
                <Text style={styles.muted}>{p.category}{p.isActive ? "" : " · Hidden"}</Text>
              </View>
              <View style={{ alignItems: "flex-end", gap: 4 }}>
                <Text style={styles.price}>{money(p.price)}</Text>
                <Text style={[styles.muted, stock === 0 && { color: colors.red }]}>{stock} in stock</Text>
              </View>
            </Pressable>
          )
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 12 },
  thumb: { width: 52, height: 52, borderRadius: 10, backgroundColor: colors.line },
  name: { fontSize: 14, fontWeight: "700", color: colors.navy },
  muted: { fontSize: 12, color: colors.muted },
  price: { fontWeight: "800", color: colors.navy },
  empty: { textAlign: "center", color: colors.muted, marginTop: 40 },
})
