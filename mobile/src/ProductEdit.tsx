import { useCallback, useEffect, useState } from "react"
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native"
import { api } from "./api"
import PhotoRow from "./PhotoRow"
import { Product, variantLabel } from "./types"
import { Button, Card, colors, Field } from "./ui"

export default function ProductEdit({ id }: { id: string }) {
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState("")
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [active, setActive] = useState(true)
  const [stock, setStock] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setError("")
    try {
      const p = await api<Product>(`/api/app/products/${id}`)
      setProduct(p)
      setName(p.name)
      setPrice(String(p.price))
      setActive(p.isActive)
      setStock(Object.fromEntries(p.variants.map((v) => [v.id, String(v.stock)])))
    } catch (e: any) {
      setError(e.message)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  if (!product) {
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <Text style={{ color: error ? colors.red : colors.muted }}>{error || "Loading…"}</Text>
        {!!error && <Button title="Try again" tone="plain" onPress={load} />}
      </View>
    )
  }

  async function save() {
    const variants = product!.variants
      .filter((v) => stock[v.id] !== String(v.stock))
      .map((v) => ({ id: v.id, stock: Number(stock[v.id] || NaN), was: v.stock }))
    if (variants.some((v) => !Number.isInteger(v.stock) || v.stock < 0)) return Alert.alert("Check the stock", "Every stock box needs a whole number.")
    setBusy(true)
    try {
      await api(`/api/app/products/${id}`, "PATCH", {
        // only what was changed is sent
        ...(name !== product!.name ? { name } : {}),
        ...(Number(price) !== product!.price ? { price: Number(price) } : {}),
        ...(active !== product!.isActive ? { isActive: active } : {}),
        variants,
      })
      Alert.alert("Saved")
    } catch (e: any) {
      Alert.alert("Not saved", e.message)
    }
    await load()
    setBusy(false)
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Card>
        {/* photos are saved straight away; reloading would lose typed changes, so only the list is updated */}
        <PhotoRow urls={product.images} onAdd={async (added) => {
          await api(`/api/app/products/${id}`, "PATCH", { addImages: added })
          setProduct((p) => (p ? { ...p, images: [...p.images, ...added] } : p))
        }} />
      </Card>
      <Card>
        <Field label="Name" value={name} onChangeText={setName} multiline />
        <Field label="Price (৳)" value={price} onChangeText={setPrice} keyboardType="number-pad" />
        <View style={styles.line}><Text style={styles.name}>Show in shop</Text><Switch value={active} onValueChange={setActive} /></View>
      </Card>
      <Card>
        <Text style={styles.name}>Stock</Text>
        {product.variants.length === 0 && <Text style={styles.muted}>No sizes yet. Add them on the website.</Text>}
        {product.variants.map((v) => (
          <View key={v.id} style={styles.line}>
            <View style={{ flex: 1 }}>
              <Text style={styles.body}>{variantLabel(v)}</Text>
              <Text style={styles.muted}>{v.sku}</Text>
            </View>
            <TextInput accessibilityLabel={`Stock for ${variantLabel(v)}`} style={styles.stock} keyboardType="number-pad" selectTextOnFocus value={stock[v.id] ?? ""} onChangeText={(t) => setStock((s) => ({ ...s, [v.id]: t }))} />
          </View>
        ))}
      </Card>
      <Button title="Save changes" busy={busy} onPress={save} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  name: { fontSize: 15, fontWeight: "700", color: colors.navy },
  body: { fontSize: 14, color: colors.navy },
  muted: { fontSize: 12, color: colors.muted },
  stock: { width: 90, minHeight: 44, borderWidth: 1, borderColor: colors.line, borderRadius: 12, textAlign: "center", color: colors.navy, fontSize: 16 },
})
