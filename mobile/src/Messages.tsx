import { useEffect, useState } from "react"
import { Screen, Toggle, useRemote } from "./parts"
import { Button, Card, colors, Field, T } from "./ui"

const PATH = "/api/admin/message-templates"
type Data = { whatsapp: { id: string; name: string; text: string }[]; sms: Record<string, { on: boolean; text: string }>; smsReady?: boolean }
const SMS: Record<string, string> = { CONFIRMED: "Order confirmed", SHIPPED: "Order shipped", DELIVERED: "Order delivered", CANCELLED: "Order cancelled" }

export default function Messages({ onBack }: { onBack: () => void }) {
  const state = useRemote<Data>(PATH)
  const [draft, setDraft] = useState<Data | null>(null)
  useEffect(() => { if (state.data) setDraft(state.data) }, [state.data])
  return (
    <Screen title="Message templates" onBack={onBack} state={state}>
      {draft && (
        <>
          <T size={13} color={colors.muted}>{"You can use {name} {order} {total} {items} {address} {tracking}"}</T>
          <T w="head">WhatsApp</T>
          {draft.whatsapp.map((m) => (
            <Card key={m.id}>
              <Field label={m.name} value={m.text} multiline onChangeText={(text) => setDraft({ ...draft, whatsapp: draft.whatsapp.map((x) => (x.id === m.id ? { ...x, text } : x)) })} />
            </Card>
          ))}
          <T w="head">Automatic SMS</T>
          {!draft.smsReady && <T size={13} color={colors.muted}>No SMS gateway is set up, so these are not sent yet.</T>}
          {Object.entries(draft.sms).map(([key, m]) => (
            <Card key={key}>
              <Toggle label={SMS[key] ?? key} on={m.on} change={(on) => setDraft({ ...draft, sms: { ...draft.sms, [key]: { ...m, on } } })} />
              <Field label="Text" value={m.text} multiline onChangeText={(text) => setDraft({ ...draft, sms: { ...draft.sms, [key]: { ...m, text } } })} />
            </Card>
          ))}
          <Button title="Save messages" busy={state.busy === "save"} onPress={() => state.send("save", "Messages saved", PATH, "PUT", { whatsapp: draft.whatsapp, sms: draft.sms })} />
        </>
      )}
    </Screen>
  )
}
