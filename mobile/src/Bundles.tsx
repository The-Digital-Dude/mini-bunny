import { useState } from "react"
import { Pressable, ScrollView, View } from "react-native"
import { ask, IconAction, Screen, slugify, Toggle, useRemote } from "./parts"
import { useProducts } from "./useList"
import { Button, Card, Chip, colors, Empty, Field, money, Search, Sheet, Stepper, T, Tag } from "./ui"

const PATH = "/api/admin/bundles"
type Item = { productId: string; quantity: number; name: string }
type Form = { id: string; name: string; slug: string; description: string; image: string; type: string; minItems: number; maxItems: number; discountPct: string; isActive: boolean; items: Item[] }
const blank: Form = { id: "", name: "", slug: "", description: "", image: "", type: "FIXED", minItems: 2, maxItems: 3, discountPct: "10", isActive: true, items: [] }
const toForm = (b: any): Form => ({
  id: b.id, name: b.name, slug: b.slug, description: b.description ?? "", image: b.image ?? "", type: b.type, minItems: b.minItems ?? 2, maxItems: b.maxItems ?? 3,
  discountPct: b.discountPct ? String(Number(b.discountPct)) : "", isActive: b.isActive,
  items: b.items.map((i: any) => ({ productId: i.productId, quantity: i.quantity, name: i.product.name })),
})

export default function Bundles({ onBack }: { onBack: () => void }) {
  const state = useRemote<any[]>(PATH)
  const [form, setForm] = useState<Form | null>(null)

  async function put(f: Form, done: string) {
    const body = { ...f, name: f.name.trim(), slug: f.slug || slugify(f.name), minItems: f.type === "PICK_N" ? f.minItems : null, maxItems: f.type === "PICK_N" ? f.maxItems : null }
    return state.send(f.id || "save", done, f.id ? `${PATH}/${f.id}` : PATH, f.id ? "PUT" : "POST", body)
  }

  return (
    <>
      <Screen title="Bundles" onBack={onBack} state={state}>
        <Button title="New bundle" icon="plus" onPress={() => setForm(blank)} />
        {!state.data?.length && <Empty icon="package" text="No bundles yet" />}
        {state.data?.map((b) => (
          <Card key={b.id}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Pressable accessibilityRole="button" style={{ flex: 1 }} onPress={() => setForm(toForm(b))}>
                <T w="bold">{b.name}</T>
                <T size={13} color={colors.muted}>{b.items.length} products, {money(b.items.reduce((n: number, i: any) => n + Number(i.product.price) * i.quantity, 0) * (1 - Number(b.discountPct ?? 0) / 100))}</T>
              </Pressable>
              <Tag tone={b.isActive ? "ok" : "bad"} text={b.isActive ? "On" : "Off"} />
              <IconAction icon="trash-2" label={`Delete ${b.name}`} onPress={() => ask("Delete bundle?", b.name, () => state.send(b.id, "Deleted", `${PATH}/${b.id}`, "DELETE"))} />
            </View>
            <Button title={b.isActive ? "Turn off" : "Turn on"} tone="plain" busy={state.busy === b.id} onPress={() => put({ ...toForm(b), isActive: !b.isActive }, "Saved")} />
          </Card>
        ))}
      </Screen>
      <Sheet visible={!!form} onClose={() => setForm(null)} title={form?.id ? "Edit bundle" : "New bundle"}>
        {form && <BundleForm form={form} setForm={setForm} busy={state.busy === (form.id || "save")} onSave={async () => { if (await put(form, "Saved")) setForm(null) }} />}
      </Sheet>
    </>
  )
}

function BundleForm({ form, setForm, busy, onSave }: { form: Form; setForm: (f: Form) => void; busy: boolean; onSave: () => void }) {
  const [query, setQuery] = useState("")
  const found = useProducts(query)
  const set = (v: Partial<Form>) => setForm({ ...form, ...v })
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
      <Field label="Name" value={form.name} onChangeText={(name) => set({ name })} />
      <Field label="Short description" value={form.description} multiline onChangeText={(description) => set({ description })} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip title="Fixed set" on={form.type === "FIXED"} onPress={() => set({ type: "FIXED" })} />
        <Chip title="Customer picks" on={form.type === "PICK_N"} onPress={() => set({ type: "PICK_N" })} />
      </View>
      {form.type === "PICK_N" && (
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View><T size={13}>At least</T><Stepper label="At least" min={1} value={form.minItems} onChange={(minItems) => set({ minItems })} /></View>
          <View><T size={13}>At most</T><Stepper label="At most" min={1} value={form.maxItems} onChange={(maxItems) => set({ maxItems })} /></View>
        </View>
      )}
      <Field label="Discount (%)" value={form.discountPct} keyboardType="number-pad" onChangeText={(t) => set({ discountPct: t.replace(/\D/g, "") })} />
      {form.items.map((i) => (
        <View key={i.productId} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <T style={{ flex: 1 }} numberOfLines={2}>{i.name}</T>
          <Stepper label={i.name} value={i.quantity} onChange={(q) => set({ items: q ? form.items.map((x) => (x.productId === i.productId ? { ...x, quantity: q } : x)) : form.items.filter((x) => x.productId !== i.productId) })} />
        </View>
      ))}
      <Search value={query} onChange={setQuery} placeholder="Search products to add" />
      {!!query && found.rows.slice(0, 6).filter((p) => !form.items.some((i) => i.productId === p.id)).map((p) => (
        <Button key={p.id} title={p.name} icon="plus" tone="plain" onPress={() => { set({ items: [...form.items, { productId: p.id, quantity: 1, name: p.name }] }); setQuery("") }} />
      ))}
      <Toggle label="Visible in shop" on={form.isActive} change={(isActive) => set({ isActive })} />
      <Button title="Save" busy={busy} disabled={!form.name.trim() || !form.items.length || Number(form.discountPct) > 100} onPress={onSave} />
    </ScrollView>
  )
}
