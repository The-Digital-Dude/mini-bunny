import { useState } from "react"
import { ScrollView, View } from "react-native"
import { ask, Screen, Toggle, useRemote } from "./parts"
import { Button, Card, colors, day, Empty, Field, money, Sheet, T, Tag } from "./ui"

const PATH = "/api/admin/gift-cards"
const blank = { amount: "", recipientName: "", recipientEmail: "", message: "", sendEmail: true }

export default function GiftCards({ onBack }: { onBack: () => void }) {
  const state = useRemote<any[]>(PATH)
  const [form, setForm] = useState<typeof blank | null>(null)
  return (
    <>
      <Screen title="Gift cards" onBack={onBack} state={state}>
        <Button title="New gift card" icon="plus" onPress={() => setForm(blank)} />
        {!state.data?.length && <Empty icon="gift" text="No gift cards yet" />}
        {state.data?.map((c) => {
          const waiting = c.paymentStatus === "PENDING_VERIFICATION"
          return (
            <Card key={c.id}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <T w="bold" selectable>{c.code}</T>
                  <T size={13} color={colors.muted}>{money(Number(c.balance))} left of {money(Number(c.amount))}, for {c.recipientName}, {day(c.createdAt)}</T>
                </View>
                <Tag tone={waiting ? "new" : c.isActive ? "ok" : "bad"} text={waiting ? "Check payment" : c.isActive ? "On" : "Off"} />
              </View>
              {waiting ? (
                <Button title="Payment received" busy={state.busy === c.id} onPress={() => ask("Approve this card?", `The code is emailed to ${c.recipientEmail}.`, () => state.send(c.id, "Approved", `${PATH}/${c.id}`, "PATCH", { paymentStatus: "PAID" }))} />
              ) : (
                <Button title={c.isActive ? "Turn off" : "Turn on"} tone="plain" busy={state.busy === c.id} onPress={() => state.send(c.id, "Saved", `${PATH}/${c.id}`, "PATCH", { isActive: !c.isActive })} />
              )}
            </Card>
          )
        })}
      </Screen>
      <Sheet visible={!!form} onClose={() => setForm(null)} title="New gift card">
        {form && (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
            <Field label="Amount (৳)" value={form.amount} keyboardType="number-pad" onChangeText={(t) => setForm({ ...form, amount: t.replace(/\D/g, "") })} />
            <Field label="Recipient name" value={form.recipientName} onChangeText={(recipientName) => setForm({ ...form, recipientName })} />
            <Field label="Recipient email" value={form.recipientEmail} keyboardType="email-address" autoCapitalize="none" onChangeText={(recipientEmail) => setForm({ ...form, recipientEmail })} />
            <Field label="Message (optional)" value={form.message} multiline onChangeText={(message) => setForm({ ...form, message })} />
            <Toggle label="Email the code to them" on={form.sendEmail} change={(sendEmail) => setForm({ ...form, sendEmail })} />
            <Button title="Create" busy={state.busy === "save"} disabled={!(Number(form.amount) > 0) || !/.+@.+\..+/.test(form.recipientEmail.trim())}
              onPress={async () => { if (await state.send("save", "Gift card created", PATH, "POST", { ...form, amount: Number(form.amount) })) setForm(null) }} />
          </ScrollView>
        )}
      </Sheet>
    </>
  )
}
