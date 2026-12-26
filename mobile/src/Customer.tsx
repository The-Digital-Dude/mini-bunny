import { useCallback, useEffect, useState } from "react"
import { Linking, Pressable, ScrollView, View } from "react-native"
import { api } from "./api"
import { Button, Card, colors, Field, Header, money, Problem, Skeleton, STATUS, statusTone, T, Tag, useToast, when } from "./ui"

type Data = {
  phone: string; name: string; address: string; note: string; delivered: number; returned: number; cancelled: number; spent: number
  orders: { id: string; orderNumber: string; status: string; total: number; createdAt: string; items: string }[]
}

export default function Customer({ phone, onBack, onOrder }: { phone: string; onBack: () => void; onOrder: (id: string) => void }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState("")
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const load = useCallback(() => {
    setError("")
    api<Data>(`/api/app/customers/${encodeURIComponent(phone)}`).then((d) => { setData(d); setNote(d.note) }).catch((e) => setError(e.message))
  }, [phone])
  useEffect(load, [load])

  async function saveNote() {
    setBusy(true)
    try {
      await api("/api/admin/customer-note", "PUT", { phone, note })
      setData((d) => (d ? { ...d, note } : d))
      toast("Note saved")
    } catch (e: any) { toast(e.message, true) }
    setBusy(false)
  }
  const digits = phone.replace(/\D/g, "").replace(/^88/, "")

  return (
    <View style={{ flex: 1 }}>
      <Header title={data?.name || phone} sub={data ? phone : undefined} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} keyboardShouldPersistTaps="handled">
        {!!error && <Problem text={error} onRetry={load} />}
        {!data ? !error && <Skeleton rows={3} height={110} /> : (
          <>
            <Card>
              <View style={{ flexDirection: "row" }}>
                {[["Spent", money(data.spent)], ["Delivered", data.delivered], ["Returned", data.returned], ["Cancelled", data.cancelled]].map(([label, value]) => (
                  <View key={label} style={{ flex: 1, alignItems: "center" }}><T w="display" size={19}>{value}</T><T size={12} color={colors.muted}>{label}</T></View>
                ))}
              </View>
              {data.returned + data.cancelled >= 2 && <Tag tone="bad" text="Often cancels or returns" />}
              <T size={13} color={colors.muted} selectable>{data.address}</T>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Button title="Call" icon="phone" tone="soft" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${phone}`)} />
                <Button title="WhatsApp" icon="message-circle" tone="soft" style={{ flex: 1 }} onPress={() => Linking.openURL(`https://wa.me/88${digits}`)} />
              </View>
            </Card>
            <Field label="Your note about this customer" value={note} onChangeText={setNote} multiline />
            {note !== data.note && <Button title="Save note" busy={busy} onPress={saveNote} />}
            <T w="head" size={14} color={colors.muted}>Orders</T>
            {data.orders.map((o) => (
              <Pressable key={o.id} accessibilityRole="button" onPress={() => onOrder(o.id)}>
                <Card style={{ gap: 4 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T w="bold">{o.orderNumber}</T><T w="display">{money(o.total)}</T></View>
                  <T size={13} color={colors.muted} numberOfLines={2}>{o.items}</T>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <T size={13} color={colors.muted}>{when(o.createdAt)}</T>
                    <Tag text={STATUS[o.status] ?? o.status} tone={statusTone(o.status)} />
                  </View>
                </Card>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  )
}
