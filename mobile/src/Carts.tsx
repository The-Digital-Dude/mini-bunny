import { Linking, View } from "react-native"
import { Screen, useRemote } from "./parts"
import { Button, Card, colors, Empty, money, T, when } from "./ui"

type Data = {
  waiting: number
  carts: { id: string; name: string | null; phone: string | null; email: string | null; total: number; at: string; items: string[]; whatsapp: string | null }[]
}

export default function Carts({ onBack }: { onBack: () => void }) {
  const state = useRemote<Data>("/api/app/carts")
  return (
    <Screen title="Abandoned carts" onBack={onBack} state={state}>
      {state.data?.carts.length === 0 && <Empty icon="shopping-cart" text="No abandoned carts" />}
      {state.data?.carts.map((c) => (
        <Card key={c.id} style={{ gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
            <T w="bold" style={{ flex: 1 }} numberOfLines={1}>{c.name || c.phone || c.email || "No name"}</T>
            <T w="bold">{money(c.total)}</T>
          </View>
          <T size={13} color={colors.muted}>{[c.phone || c.email, when(c.at)].filter(Boolean).join(", ")}</T>
          {c.items.map((line, i) => <T key={i} size={13} numberOfLines={1}>{line}</T>)}
          {!!c.phone && (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button title="Call" icon="phone" tone="plain" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${c.phone}`)} />
              {!!c.whatsapp && <Button title="WhatsApp" icon="message-circle" tone="soft" style={{ flex: 1 }} onPress={() => Linking.openURL(c.whatsapp!)} />}
            </View>
          )}
        </Card>
      ))}
      {!!state.data && state.data.waiting > state.data.carts.length && <T size={13} color={colors.muted}>Showing the newest {state.data.carts.length} of {state.data.waiting}.</T>}
    </Screen>
  )
}
