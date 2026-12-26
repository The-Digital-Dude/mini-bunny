import { useEffect, useState } from "react"
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native"
import { api } from "./api"
import PhotoRow from "./PhotoRow"
import { Button, Card, Chip, colors, Field } from "./ui"

type Category = { id: string; name: string; parent: { name: string } | null }
type Size = { size: string; color: string; stock: string }

export default function ProductNew({ onDone }: { onDone: (id: string) => void }) {
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryId, setCategoryId] = useState("")
  const [images, setImages] = useState<string[]>([])
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [description, setDescription] = useState("")
  const [sizes, setSizes] = useState<Size[]>([{ size: "", color: "", stock: "" }])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const loadCategories = () => {
    setError("")
    api<Category[]>("/api/admin/categories").then(setCategories).catch((e) => setError(e.message))
  }
  useEffect(loadCategories, [])

  const change = (i: number, patch: Partial<Size>) => setSizes((all) => all.map((s, j) => (j === i ? { ...s, ...patch } : s)))

  async function save() {
    if (!name.trim() || !(Number(price) > 0) || !categoryId) return Alert.alert("Not finished", "Give a name, a price and a category.")
    if (sizes.some((s) => s.stock && !/^\d+$/.test(s.stock))) return Alert.alert("Check the stock", "Stock must be a whole number.")
    setBusy(true)
    // a Bangla-only name has no letters for a web address, so one is made up
    const base = name.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/^-+|-+$/g, "") || "product"
    const body = {
      name: name.trim(), price: Number(price), categoryId, description: description.trim(), isActive: true, isFeatured: false,
      images: images.map((url) => ({ url })),
      variants: sizes.map((s) => ({ size: s.size.trim() || "One Size", color: s.color.trim() || "Default", stock: Number(s.stock) || 0 })),
    }
    const create = (slug: string) => api<{ id: string }>("/api/admin/products", "POST", { ...body, slug })
    try {
      const made = await create(base === "product" ? `product-${Date.now().toString(36)}` : base).catch((e) => {
        if (!/duplicate value on slug/i.test(e.message)) throw e
        return create(`${base}-${Date.now().toString(36)}`)
      })
      onDone(made.id)
    } catch (e: any) {
      Alert.alert("Not saved", e.message)
      setBusy(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Card><PhotoRow urls={images} onAdd={(added) => setImages((all) => [...all, ...added])} /></Card>
      <Card>
        <Field label="Name" value={name} onChangeText={setName} />
        <Field label="Price (৳)" value={price} onChangeText={setPrice} keyboardType="number-pad" />
        <Field label="Description (optional)" value={description} onChangeText={setDescription} multiline />
      </Card>
      <Card>
        <Text style={styles.name}>Category</Text>
        {!!error && <><Text style={{ color: colors.red }}>{error}</Text><Button title="Try again" tone="plain" onPress={loadCategories} /></>}
        <View style={styles.chips}>
          {categories.map((c) => <Chip key={c.id} title={c.parent ? `${c.parent.name} › ${c.name}` : c.name} on={categoryId === c.id} onPress={() => setCategoryId(c.id)} />)}
        </View>
      </Card>
      <Card>
        <Text style={styles.name}>Sizes and stock</Text>
        {sizes.map((s, i) => (
          <View key={i} style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}><Field label="Size" placeholder="One size" value={s.size} onChangeText={(t) => change(i, { size: t })} /></View>
            <View style={{ flex: 1 }}><Field label="Colour" placeholder="Optional" value={s.color} onChangeText={(t) => change(i, { color: t })} /></View>
            <View style={{ width: 76 }}><Field label="Stock" placeholder="0" value={s.stock} keyboardType="number-pad" onChangeText={(t) => change(i, { stock: t })} /></View>
          </View>
        ))}
        <Button title="+ Another size" tone="plain" onPress={() => setSizes((all) => [...all, { size: "", color: "", stock: "" }])} />
        {sizes.length > 1 && <Button title="Remove last size" tone="danger" onPress={() => setSizes((all) => all.slice(0, -1))} />}
      </Card>
      <Button title="Add product" busy={busy} onPress={save} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  name: { fontSize: 15, fontWeight: "700", color: colors.navy },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
})
