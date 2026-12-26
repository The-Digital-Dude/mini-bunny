import { useState } from "react"
import { Alert, Image, KeyboardAvoidingView, Pressable, ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { api } from "./api"
import { useProducts } from "./useList"
import { Product, variantLabel } from "./types"
import { Button, Card, Chip, colors, Field, Header, money, Search, Sheet, Skeleton, Stepper, T, useToast } from "./ui"

export type ExchangeItem = { id: string; productId: string; variantId: string; name: string; size: string; color: string; quantity: number; image: string | null }
type Pick = { quantity: number; product: Product | null; newVariantId: string }

/** What is coming back, what goes out instead, and the delivery charge. */
export default function Exchange({ orderId, items, onBack, onDone }: { orderId: string; items: ExchangeItem[]; onBack: () => void; onDone: (newOrderId: string) => void }) {
  const [picks, setPicks] = useState<Record<string, Pick>>({})
  const [charge, setCharge] = useState("")
  const [note, setNote] = useState("")
  const [searching, setSearching] = useState("")
  const [query, setQuery] = useState("")
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const bottom = useSafeAreaInsets().bottom
  const change = (id: string, value: Partial<Pick>) => setPicks((all) => ({ ...all, [id]: { ...all[id], ...value } }))

  async function choose(item: ExchangeItem) {
    if (picks[item.id]) return setPicks(({ [item.id]: _, ...rest }) => rest)
    setPicks((all) => ({ ...all, [item.id]: { quantity: item.quantity, product: null, newVariantId: "" } }))
    try {
      const product = await api<Product>(`/api/app/products/${item.productId}`)
      change(item.id, { product })
    } catch (e: any) { toast(e.message, true) }
  }

  const chosen = Object.entries(picks)
  const ready = chosen.length > 0 && chosen.every(([, p]) => p.newVariantId)

  async function create(ignoreWindow = false) {
    setBusy(true)
    try {
      const out = await api<{ id: string; orderNumber: string }>(`/api/admin/orders/${orderId}/exchange`, "POST", {
        returns: chosen.map(([orderItemId, p]) => ({ orderItemId, newVariantId: p.newVariantId, quantity: p.quantity })),
        deliveryCharge: Number(charge) || 0, note, ignoreWindow,
      })
      toast(`Exchange ${out.orderNumber} created`)
      onDone(out.id)
    } catch (e: any) {
      if (/exchange window/i.test(e.message)) Alert.alert("Past the exchange window", e.message.replace(/ Tick.*$/, ""), [{ text: "Cancel" }, { text: "Allow anyway", onPress: () => create(true) }])
      else toast(e.message, true)
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Header title="Exchange" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} keyboardShouldPersistTaps="handled">
        <T color={colors.muted}>Tap what is coming back, then choose what to send.</T>
        {items.map((item) => {
          const pick = picks[item.id]
          return (
            <Card key={item.id} style={pick && { borderWidth: 2, borderColor: colors.blue }}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!pick }} onPress={() => choose(item)} style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: colors.fur, overflow: "hidden" }}>{item.image && <Image source={{ uri: item.image }} style={{ width: 52, height: 52 }} />}</View>
                <View style={{ flex: 1 }}><T w="bold">{item.name}</T><T size={13} color={colors.muted}>{variantLabel(item)}, {item.quantity} bought</T></View>
                <T w="bold" color={colors.blue}>{pick ? "Remove" : "Select"}</T>
              </Pressable>
              {pick && (
                <>
                  {item.quantity > 1 && <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><T>How many come back</T><Stepper label="quantity coming back" value={pick.quantity} min={1} max={item.quantity} onChange={(n) => change(item.id, { quantity: n })} /></View>}
                  <T w="medium" size={13} color={colors.muted}>Send instead{pick.product ? `: ${pick.product.name}` : ""}</T>
                  {!pick.product ? <Skeleton rows={1} height={42} /> : (
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                      {pick.product.variants.filter((v) => v.id !== item.variantId).map((v) => (
                        <Chip key={v.id} disabled={v.stock < 1} on={pick.newVariantId === v.id} title={`${variantLabel(v)}, ${v.stock ? money(v.price) : "sold out"}`} onPress={() => change(item.id, { newVariantId: v.id })} />
                      ))}
                    </View>
                  )}
                  <Button title="A different product" tone="plain" icon="search" onPress={() => { setQuery(""); setSearching(item.id) }} />
                </>
              )}
            </Card>
          )
        })}
        <Field label="Delivery charge to collect (৳)" value={charge} keyboardType="number-pad" onChangeText={(t) => setCharge(t.replace(/\D/g, ""))} />
        <Field label="Note (optional)" value={note} onChangeText={setNote} />
      </ScrollView>
      <View style={{ padding: 14, paddingBottom: bottom + 12, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.line }}>
        <Button title="Create exchange order" busy={busy} disabled={!ready} onPress={() => create()} />
      </View>
      <Sheet visible={!!searching} onClose={() => setSearching("")} title="Send a different product">
        {!!searching && <Finder query={query} setQuery={setQuery} onPick={(product) => { change(searching, { product, newVariantId: "" }); setSearching("") }} />}
      </Sheet>
    </KeyboardAvoidingView>
  )
}

function Finder({ query, setQuery, onPick }: { query: string; setQuery: (q: string) => void; onPick: (p: Product) => void }) {
  const list = useProducts(query)
  return (
    <>
      <Search value={query} onChange={setQuery} placeholder="Name or code" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
        {list.loading && !list.rows.length && <Skeleton rows={3} height={60} />}
        {list.rows.map((p) => <Pressable key={p.id} accessibilityRole="button" onPress={() => onPick(p)}><Card><T w="bold">{p.name}</T><T size={13} color={colors.muted}>{money(p.price)}</T></Card></Pressable>)}
      </ScrollView>
    </>
  )
}
