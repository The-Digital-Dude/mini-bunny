import { useEffect, useState } from "react"
import { KeyboardAvoidingView, Pressable, ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { api } from "./api"
import type { PurchaseLine } from "./Stock"
import { useProducts } from "./useList"
import { Product, variantLabel } from "./types"
import { Button, Card, Chip, colors, Field, Header, Icon, money, Search, Sheet, Skeleton, Stepper, T, useToast } from "./ui"

/** What you are buying, from whom, and what each piece costs you. */
export default function NewPurchase({ start, onBack, onDone }: { start: PurchaseLine[]; onBack: () => void; onDone: () => void }) {
  const [lines, setLines] = useState(start)
  const [suppliers, setSuppliers] = useState<{ id: string; name: string }[] | null>(null)
  const [supplierId, setSupplierId] = useState("")
  const [note, setNote] = useState("")
  const [picking, setPicking] = useState(false)
  const [query, setQuery] = useState("")
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const bottom = useSafeAreaInsets().bottom

  useEffect(() => {
    api<{ rows: { id: string; name: string }[] }>("/api/app/stock?view=suppliers")
      .then((r) => { setSuppliers(r.rows); if (r.rows.length === 1) setSupplierId(r.rows[0].id) })
      .catch((e) => toast(e.message, true))
  }, [])

  const change = (id: string, value: Partial<PurchaseLine>) => setLines((all) => all.map((l) => (l.variantId === id ? { ...l, ...value } : l)))
  const total = lines.reduce((s, l) => s + l.quantity * l.cost, 0)
  const ready = !!supplierId && lines.length > 0 && lines.every((l) => l.quantity > 0)

  async function save() {
    setBusy(true)
    try {
      await api("/api/admin/purchase-orders", "POST", { supplierId, note, items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity, costPrice: l.cost })) })
      toast("Purchase saved")
      onDone()
    } catch (e: any) {
      toast(e.message, true)
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Header title="New purchase" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} keyboardShouldPersistTaps="handled">
        <T w="bold">From</T>
        {!suppliers ? <Skeleton rows={1} height={42} /> : !suppliers.length ? <T color={colors.red}>Add a supplier first, under Stock, Suppliers.</T> : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{suppliers.map((s) => <Chip key={s.id} title={s.name} on={supplierId === s.id} onPress={() => setSupplierId(s.id)} />)}</View>
        )}
        {lines.map((l) => (
          <Card key={l.variantId}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <T w="bold" style={{ flex: 1 }}>{l.item}</T>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${l.item}`} hitSlop={12} onPress={() => setLines((all) => all.filter((x) => x.variantId !== l.variantId))}><Icon name="x" color={colors.muted} /></Pressable>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Stepper label={`quantity of ${l.item}`} value={l.quantity} onChange={(quantity) => change(l.variantId, { quantity })} />
              <View style={{ flex: 1 }}><Field label="Cost each (৳)" value={l.cost ? String(l.cost) : ""} keyboardType="number-pad" onChangeText={(t) => change(l.variantId, { cost: Number(t.replace(/\D/g, "")) || 0 })} /></View>
            </View>
          </Card>
        ))}
        <Button title="Add a product" icon="plus" tone="plain" onPress={() => { setQuery(""); setPicking(true) }} />
        <Field label="Note (optional)" value={note} onChangeText={setNote} />
      </ScrollView>
      <View style={{ padding: 14, paddingBottom: bottom + 12, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.line }}>
        <Button title={`Save purchase, ${money(total)}`} busy={busy} disabled={!ready} onPress={save} />
      </View>
      <Sheet visible={picking} onClose={() => setPicking(false)} title="Add a product">
        {picking && <Finder query={query} setQuery={setQuery} onPick={(line) => { setLines((all) => (all.some((l) => l.variantId === line.variantId) ? all : [...all, line])); setPicking(false) }} />}
      </Sheet>
    </KeyboardAvoidingView>
  )
}

function Finder({ query, setQuery, onPick }: { query: string; setQuery: (q: string) => void; onPick: (l: PurchaseLine) => void }) {
  const list = useProducts(query)
  const [product, setProduct] = useState<Product | null>(null)
  return (
    <>
      <Search value={query} onChange={(t) => { setProduct(null); setQuery(t) }} placeholder="Name or code" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
        {list.loading && !list.rows.length && <Skeleton rows={3} height={60} />}
        {(product ? [product] : list.rows).map((p) => <Pressable key={p.id} accessibilityRole="button" onPress={() => setProduct(product ? null : p)}><Card><T w="bold">{p.name}</T></Card></Pressable>)}
        {product && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {product.variants.map((v) => <Chip key={v.id} title={`${variantLabel(v)}, ${v.stock} left`} onPress={() => onPick({ variantId: v.id, item: `${product.name}, ${variantLabel(v)}`, quantity: 1, cost: 0 })} />)}
          </View>
        )}
      </ScrollView>
    </>
  )
}
