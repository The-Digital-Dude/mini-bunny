import { useCallback, useEffect, useState } from "react"
import { Alert, KeyboardAvoidingView, Linking, Pressable, RefreshControl, ScrollView, View } from "react-native"
import { api } from "./api"
import { API_URL } from "./config"
import { Button, Card, Chip, colors, Empty, Field, Header, money, Problem, Sheet, Skeleton, T, Tag, useToast, when } from "./ui"

export type PurchaseLine = { variantId: string; item: string; quantity: number; cost: number }
export type StockTab = "reorder" | "purchases" | "suppliers" | "waiting" | "history"
const TABS: [StockTab, string][] = [["reorder", "To reorder"], ["purchases", "Purchases"], ["suppliers", "Suppliers"], ["waiting", "Waiting"], ["history", "History"]]
const EMPTY: Record<StockTab, string> = { reorder: "Nothing needs reordering", purchases: "No purchases yet", suppliers: "No suppliers yet", waiting: "No one is waiting", history: "No stock changes yet" }
const REASON: Record<string, string> = { SALE: "Sold", SALE_CANCELLED: "Order cancelled", PURCHASE_RECEIVED: "Purchase received", MANUAL_ADJUSTMENT: "Corrected by hand", RETURN: "Returned" }
const blank = { name: "", phone: "", note: "" }

export default function Stock({ tab, setTab, reload, onBack, onPurchase }: { tab: StockTab; setTab: (t: StockTab) => void; reload: number; onBack: () => void; onPurchase: (lines: PurchaseLine[]) => void }) {
  const [data, setData] = useState<{ tab: StockTab; rows: any[] } | null>(null)
  const [error, setError] = useState("")
  const [adding, setAdding] = useState(false)
  const [supplier, setSupplier] = useState(blank)
  const [busy, setBusy] = useState("")
  const toast = useToast()

  const load = useCallback(() => {
    setError("")
    return api<{ rows: any[] }>(`/api/app/stock?view=${tab}`).then((r) => setData({ tab, rows: r.rows })).catch((e) => setError(e.message))
  }, [tab])
  useEffect(() => { load() }, [load, reload])
  // rows from the tab just left must not be drawn with this tab's layout
  const rows = data?.tab === tab ? data.rows : null

  async function act(id: string, done: string, path: string, method: "POST" | "PATCH", body?: object) {
    setBusy(id)
    try {
      await api(path, method, body)
      toast(done)
      await load()
    } catch (e: any) { toast(e.message, true) }
    setBusy("")
  }
  const confirm = (title: string, message: string, then: () => void) => Alert.alert(title, message, [{ text: "No" }, { text: "Yes", onPress: then }])
  const line = (r: any): PurchaseLine => ({ variantId: r.id, item: r.item, quantity: r.suggested, cost: r.cost })

  return (
    <View style={{ flex: 1 }}>
      <Header title="Stock" onBack={onBack} />
      <View style={{ paddingTop: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 14, paddingBottom: 4 }}>
          {TABS.map(([t, label]) => <Chip key={t} title={label} on={tab === t} onPress={() => setTab(t)} />)}
        </ScrollView>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        {!!error && <Problem text={error} onRetry={load} />}
        {!rows ? !error && <Skeleton /> : !rows.length ? <Empty icon="package" text={EMPTY[tab]} /> : null}

        {tab === "reorder" && !!rows?.length && (
          <>
            <T size={13} color={colors.muted}>From the last 30 days of sales, enough for the next 30.</T>
            <Button title={`Start a purchase with all ${rows.length}`} icon="shopping-cart" onPress={() => onPurchase(rows.map(line))} />
          </>
        )}
        {tab === "reorder" && rows?.map((r) => (
          <Pressable key={r.id} accessibilityRole="button" onPress={() => onPurchase([line(r)])}>
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ flex: 1 }}><T w="bold">{r.item}</T><T size={13} color={r.stock ? colors.muted : colors.red}>{r.stock ? `${r.stock} left` : "Sold out"}, {r.sold} sold</T></View>
              <View style={{ alignItems: "center" }}><T w="display" size={22} color={colors.blue}>{r.suggested}</T><T size={11} color={colors.muted}>to buy</T></View>
            </Card>
          </Pressable>
        ))}

        {tab === "purchases" && rows && <Button title="New purchase" icon="plus" tone="plain" onPress={() => onPurchase([])} />}
        {tab === "purchases" && rows?.map((p) => (
          <Card key={p.id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}><T w="bold" style={{ flex: 1 }}>{p.supplier}</T><Tag tone={p.status === "RECEIVED" ? "done" : p.status === "CANCELLED" ? "bad" : "new"} text={p.status === "RECEIVED" ? "Received" : p.status === "CANCELLED" ? "Cancelled" : "On the way"} /></View>
            <T size={13} color={colors.muted}>{p.number}, {when(p.createdAt)}</T>
            {p.items.map((i: string, n: number) => <T key={n} size={14}>{i}</T>)}
            <T w="display">{money(p.total)}</T>
            {p.status === "PENDING" && (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button title="Cancel" tone="danger" onPress={() => confirm("Cancel this purchase?", "Stock is not changed.", () => act(p.id, "Purchase cancelled", `/api/admin/purchase-orders/${p.id}`, "PATCH", { status: "CANCELLED" }))} />
                <Button title="Goods received" icon="check" style={{ flex: 1 }} busy={busy === p.id} onPress={() => confirm("Add these to stock?", "Do this once the parcel is counted. It cannot be undone here.", () => act(p.id, "Added to stock", `/api/admin/purchase-orders/${p.id}`, "PATCH", { status: "RECEIVED" }))} />
              </View>
            )}
          </Card>
        ))}

        {tab === "suppliers" && rows && <Button title="Add supplier" icon="plus" tone="plain" onPress={() => { setSupplier(blank); setAdding(true) }} />}
        {tab === "suppliers" && rows?.map((s) => (
          <Card key={s.id} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}><T w="bold">{s.name}</T><T size={13} color={colors.muted}>{[s.phone, `${s.orders} ${s.orders === 1 ? "purchase" : "purchases"}`].filter(Boolean).join(", ")}</T>{!!s.note && <T size={13} color={colors.muted}>{s.note}</T>}</View>
            {!!s.phone && <Button title="Call" icon="phone" tone="soft" onPress={() => Linking.openURL(`tel:${s.phone}`)} />}
          </Card>
        ))}

        {tab === "waiting" && rows?.map((a) => (
          <Card key={a.id}>
            <T w="bold">{a.item}</T>
            <T size={13} color={colors.muted}>{a.email}, asked {when(a.createdAt)}</T>
            {a.stock > 0
              ? <Button title={`Email them: back in stock (${a.stock})`} icon="mail" tone="soft" busy={busy === a.id} onPress={() => confirm("Send the email?", a.email, () => act(a.id, "Email sent", `/api/admin/stock-alerts/${a.id}/notify`, "POST"))} />
              : <Tag tone="bad" text="Still sold out" />}
          </Card>
        ))}

        {tab === "history" && rows?.map((m) => (
          <Card key={m.id} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <T w="display" size={19} color={m.delta < 0 ? colors.red : colors.green} style={{ width: 52 }}>{m.delta > 0 ? `+${m.delta}` : m.delta}</T>
            <View style={{ flex: 1 }}><T w="medium">{m.item}</T><T size={12} color={colors.muted}>{REASON[m.reason] ?? m.reason}, {when(m.createdAt)}</T></View>
          </Card>
        ))}

        {tab === "reorder" && rows && <Button title="Print labels on the website" icon="printer" tone="plain" onPress={() => Linking.openURL(`${API_URL}/admin/labels`)} />}
      </ScrollView>

      <Sheet visible={adding} onClose={() => setAdding(false)} title="Add supplier">
        <KeyboardAvoidingView behavior="padding" style={{ gap: 10 }}>
          <Field label="Name" value={supplier.name} onChangeText={(name) => setSupplier((s) => ({ ...s, name }))} />
          <Field label="Phone" value={supplier.phone} keyboardType="phone-pad" onChangeText={(phone) => setSupplier((s) => ({ ...s, phone }))} />
          <Field label="Note" value={supplier.note} onChangeText={(note) => setSupplier((s) => ({ ...s, note }))} />
          <Button title="Save supplier" busy={busy === "add"} disabled={!supplier.name.trim()} onPress={async () => { await act("add", "Supplier added", "/api/admin/suppliers", "POST", supplier); setAdding(false) }} />
        </KeyboardAvoidingView>
      </Sheet>
    </View>
  )
}
