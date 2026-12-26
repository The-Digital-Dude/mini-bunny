import { useEffect, useState } from "react"
import { ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { api } from "./api"
import PhotoRow from "./PhotoRow"
import { Button, Card, Chip, colors, Field, Header, Problem, Sheet, T, useToast } from "./ui"

type Category = { id: string; name: string; parent: { name: string } | null }
type Size = { size: string; color: string; stock: string }
const label = (c: Category) => (c.parent ? `${c.parent.name} › ${c.name}` : c.name)

export default function ProductNew({ onBack, onDone }: { onBack: () => void; onDone: (id: string) => void }) {
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryId, setCategoryId] = useState("")
  const [choosing, setChoosing] = useState(false)
  const [images, setImages] = useState<string[]>([])
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [description, setDescription] = useState("")
  const [sizes, setSizes] = useState<Size[]>([{ size: "", color: "", stock: "" }])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const toast = useToast()
  const bottom = useSafeAreaInsets().bottom

  const loadCategories = () => {
    setError("")
    api<Category[]>("/api/admin/categories").then(setCategories).catch((e) => setError(e.message))
  }
  useEffect(loadCategories, [])

  const change = (i: number, value: Partial<Size>) => setSizes((all) => all.map((s, j) => (j === i ? { ...s, ...value } : s)))
  const chosen = categories.find((c) => c.id === categoryId)

  async function save() {
    if (!name.trim() || !(Number(price) > 0) || !categoryId) return toast("Give a name, a price and a category", true)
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
      toast("Product added")
      onDone(made.id)
    } catch (e: any) {
      toast(e.message, true)
      setBusy(false)
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Header title="Add product" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} keyboardShouldPersistTaps="handled">
        <PhotoRow urls={images} onAdd={(urls) => setImages((all) => [...all, ...urls])} onRemove={(url) => setImages((all) => all.filter((u) => u !== url))} />
        <Field label="Name" value={name} onChangeText={setName} />
        <Field label="Price (৳)" value={price} onChangeText={setPrice} keyboardType="number-pad" />
        {error ? <Problem text={error} onRetry={loadCategories} /> : <Button title={chosen ? `Category: ${label(chosen)}` : "Choose category"} icon="folder" tone="plain" onPress={() => setChoosing(true)} />}
        <Field label="Description (optional)" value={description} onChangeText={setDescription} multiline />
        <Card>
          <T w="bold">Sizes and stock</T>
          {sizes.map((s, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}><Field label="Size" placeholder="One size" value={s.size} onChangeText={(t) => change(i, { size: t })} /></View>
              <View style={{ flex: 1 }}><Field label="Colour" placeholder="Optional" value={s.color} onChangeText={(t) => change(i, { color: t })} /></View>
              <View style={{ width: 72 }}><Field label="Stock" placeholder="0" value={s.stock} keyboardType="number-pad" onChangeText={(t) => change(i, { stock: t.replace(/\D/g, "") })} /></View>
            </View>
          ))}
          <Button title="Another size" icon="plus" tone="plain" onPress={() => setSizes((all) => [...all, { size: "", color: "", stock: "" }])} />
          {sizes.length > 1 && <Button title="Remove last size" tone="danger" onPress={() => setSizes((all) => all.slice(0, -1))} />}
        </Card>
      </ScrollView>
      <View style={{ padding: 14, paddingBottom: bottom + 12, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.line }}>
        <Button title="Add product" busy={busy} onPress={save} />
      </View>
      <Sheet visible={choosing} onClose={() => setChoosing(false)} title="Category">
        <ScrollView contentContainerStyle={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {categories.map((c) => <Chip key={c.id} title={label(c)} on={categoryId === c.id} onPress={() => { setCategoryId(c.id); setChoosing(false) }} />)}
        </ScrollView>
      </Sheet>
    </View>
  )
}
