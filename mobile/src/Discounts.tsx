import { useState } from "react"
import { ScrollView, View } from "react-native"
import { ask, IconAction, Screen, useRemote } from "./parts"
import { Button, Card, Chip, colors, Empty, Field, money, Sheet, T, Tag } from "./ui"

const PATH = "/api/admin/auto-discounts"
const RULES: [string, string][] = [["SPEND_X_GET_PERCENT", "Spend an amount"], ["BUY_X_ITEMS_GET_PERCENT", "Buy any items"], ["BUY_X_GET_PERCENT", "Same product"]]
const blank = { name: "", ruleType: "SPEND_X_GET_PERCENT", threshold: "", discountPct: "" }
const rule = (d: any) => d.ruleType === "SPEND_X_GET_PERCENT" ? `spend ${money(Number(d.thresholdAmt))}` : d.ruleType === "BUY_X_GET_PERCENT" ? `buy ${d.thresholdQty} of one product` : `buy ${d.thresholdQty} items`

export default function Discounts({ onBack }: { onBack: () => void }) {
  const state = useRemote<{ discounts: any[] }>(PATH)
  const [form, setForm] = useState<typeof blank | null>(null)
  const spend = form?.ruleType === "SPEND_X_GET_PERCENT"
  return (
    <>
      <Screen title="Auto discounts" onBack={onBack} state={state}>
        <Button title="New discount" icon="plus" onPress={() => setForm(blank)} />
        {!state.data?.discounts.length && <Empty icon="percent" text="No automatic discounts yet" />}
        {state.data?.discounts.map((d) => (
          <Card key={d.id}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ flex: 1 }}><T w="bold">{d.name}</T><T size={13} color={colors.muted}>{Number(d.discountPct)}% off when they {rule(d)}</T></View>
              <Tag tone={d.isActive ? "ok" : "bad"} text={d.isActive ? "On" : "Off"} />
              <IconAction icon="trash-2" label={`Delete ${d.name}`} onPress={() => ask("Delete discount?", d.name, () => state.send(d.id, "Deleted", `${PATH}/${d.id}`, "DELETE"))} />
            </View>
            <Button title={d.isActive ? "Turn off" : "Turn on"} tone="plain" busy={state.busy === d.id} onPress={() => state.send(d.id, "Saved", `${PATH}/${d.id}`, "PATCH", { isActive: !d.isActive })} />
          </Card>
        ))}
      </Screen>
      <Sheet visible={!!form} onClose={() => setForm(null)} title="New discount">
        {form && (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
            <Field label="Name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {RULES.map(([key, label]) => <Chip key={key} title={label} on={form.ruleType === key} onPress={() => setForm({ ...form, ruleType: key })} />)}
            </View>
            <Field label={spend ? "Smallest cart (৳)" : "How many"} value={form.threshold} keyboardType="number-pad" onChangeText={(t) => setForm({ ...form, threshold: t.replace(/\D/g, "") })} />
            <Field label="Discount (%)" value={form.discountPct} keyboardType="number-pad" onChangeText={(t) => setForm({ ...form, discountPct: t.replace(/\D/g, "") })} />
            <Button title="Create" busy={state.busy === "save"} disabled={!form.name.trim() || !(Number(form.threshold) > 0) || !(Number(form.discountPct) > 0 && Number(form.discountPct) <= 100)}
              onPress={async () => { if (await state.send("save", "Discount created", PATH, "POST", { name: form.name.trim(), ruleType: form.ruleType, discountPct: Number(form.discountPct), [spend ? "thresholdAmt" : "thresholdQty"]: Number(form.threshold) })) setForm(null) }} />
          </ScrollView>
        )}
      </Sheet>
    </>
  )
}
