import { useCallback, useEffect, useState } from "react"
import { Alert, Pressable, ScrollView, Switch, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { api } from "./api"
import PhotoRow from "./PhotoRow"
import { Product, variantLabel } from "./types"
import { money, Button, Card, colors, Field, Header, Icon, Problem, Skeleton, Stepper, T, useToast } from "./ui"

type Added = { size: string; color: string; stock: string }

export default function ProductEdit({ id, onBack }: { id: string; onBack: () => void }) {
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState("")
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [regular, setRegular] = useState("")
  const [active, setActive] = useState(true)
  const [stock, setStock] = useState<Record<string, number>>({})
  const [added, setAdded] = useState<Added[]>([])
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const bottom = useSafeAreaInsets().bottom

  const load = useCallback(async () => {
    setError("")
    try {
      const p = await api<Product>(`/api/app/products/${id}`)
      setProduct(p)
      setName(p.name)
      setPrice(String(p.price))
      setRegular(p.comparePrice ? String(p.comparePrice) : "")
      setActive(p.isActive)
      setStock(Object.fromEntries(p.variants.map((v) => [v.id, v.stock])))
      setAdded([])
    } catch (e: any) {
      setError(e.message)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  if (!product) {
    return (
      <View style={{ flex: 1 }}>
        <Header title="Product" onBack={onBack} />
        <View style={{ padding: 14 }}>{error ? <Problem text={error} onRetry={load} /> : <Skeleton rows={3} height={120} />}</View>
      </View>
    )
  }

  const patch = (body: object) => api(`/api/app/products/${id}`, "PATCH", body)
  const confirm = (title: string, message: string, then: () => void) => Alert.alert(title, message, [{ text: "No" }, { text: "Yes", onPress: then }])

  async function save() {
    const variants = product!.variants.filter((v) => stock[v.id] !== v.stock).map((v) => ({ id: v.id, stock: stock[v.id], was: v.stock }))
    setBusy(true)
    try {
      await patch({
        // only what was changed is sent
        ...(name !== product!.name ? { name } : {}),
        ...(Number(price) !== product!.price ? { price: Number(price) } : {}),
        ...(Number(regular) !== (product!.comparePrice ?? 0) ? { comparePrice: Number(regular) || null } : {}),
        ...(active !== product!.isActive ? { isActive: active } : {}),
        variants,
        addVariants: added.map((a) => ({ size: a.size, color: a.color, stock: Number(a.stock) || 0 })),
      })
      toast("Saved")
      await load()
    } catch (e: any) {
      toast(e.message, true)
    }
    setBusy(false)
  }

  // photos and removals are saved straight away; only that part is refreshed, so typed changes stay
  const removePhoto = (url: string) => confirm("Remove this photo?", "It disappears from the shop.", async () => {
    try {
      await patch({ removeImages: [url] })
      setProduct((p) => (p ? { ...p, images: p.images.filter((u) => u !== url) } : p))
      toast("Photo removed")
    } catch (e: any) { toast(e.message, true) }
  })
  const removeSize = (variantId: string, label: string) => confirm(`Remove ${label}?`, "This size is deleted from the product.", async () => {
    try {
      await patch({ removeVariants: [variantId] })
      setProduct((p) => (p ? { ...p, variants: p.variants.filter((v) => v.id !== variantId) } : p))
      toast("Size removed")
    } catch (e: any) { toast(e.message, true) }
  })
  const change = (i: number, value: Partial<Added>) => setAdded((all) => all.map((a, j) => (j === i ? { ...a, ...value } : a)))

  return (
    <View style={{ flex: 1 }}>
      <Header title={product.name} sub={product.category} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} keyboardShouldPersistTaps="handled">
        <PhotoRow urls={product.images} onRemove={removePhoto} onAdd={async (urls) => {
          await patch({ addImages: urls })
          setProduct((p) => (p ? { ...p, images: [...p.images, ...urls] } : p))
        }} />
        <Field label="Name" value={name} onChangeText={setName} multiline />
        <Field label="Sale price (৳)" value={price} onChangeText={setPrice} keyboardType="number-pad" />
        <Field label="Regular price (৳), crossed out in the shop" value={regular} onChangeText={setRegular} keyboardType="number-pad" />
        <Card style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View><T w="bold">Show in shop</T><T size={13} color={colors.muted}>{active ? "Customers can see it" : "Hidden from customers"}</T></View>
          <Switch value={active} onValueChange={setActive} trackColor={{ true: colors.blue }} accessibilityLabel="Show in shop" />
        </Card>
        <Card>
          <T w="bold">Stock</T>
          {product.variants.map((v) => (
            <View key={v.id} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ flex: 1 }}><T>{variantLabel(v)}{v.price !== product.price ? `, ${money(v.price)}` : ""}</T><T size={11} color={colors.muted} numberOfLines={1}>{v.sku}</T></View>
              <Stepper label={`stock for ${variantLabel(v)}`} value={stock[v.id] ?? 0} onChange={(n) => setStock((s) => ({ ...s, [v.id]: n }))} />
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${variantLabel(v)}`} onPress={() => removeSize(v.id, variantLabel(v))} hitSlop={8}><Icon name="trash-2" size={18} color={colors.muted} /></Pressable>
            </View>
          ))}
          {added.map((a, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}><Field label="New size" value={a.size} onChangeText={(t) => change(i, { size: t })} /></View>
              <View style={{ flex: 1 }}><Field label="Colour" value={a.color} onChangeText={(t) => change(i, { color: t })} /></View>
              <View style={{ width: 72 }}><Field label="Stock" value={a.stock} keyboardType="number-pad" onChangeText={(t) => change(i, { stock: t.replace(/\D/g, "") })} /></View>
            </View>
          ))}
          <Button title="Add a size" icon="plus" tone="plain" onPress={() => setAdded((all) => [...all, { size: "", color: "", stock: "" }])} />
        </Card>
      </ScrollView>
      <View style={{ padding: 14, paddingBottom: bottom + 12, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.line }}>
        <Button title="Save changes" busy={busy} onPress={save} />
      </View>
    </View>
  )
}
