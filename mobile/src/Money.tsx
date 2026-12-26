import { useCallback, useEffect, useState } from "react"
import { Alert, KeyboardAvoidingView, Linking, Pressable, RefreshControl, ScrollView, View } from "react-native"
import { api } from "./api"
import { Button, Card, Chip, colors, day, Empty, Field, Header, Icon, money, Problem, Sheet, Skeleton, T, Tag, useToast } from "./ui"

export type MoneyTab = "sales" | "expenses" | "cod" | "dues"
const TABS: [MoneyTab, string][] = [["sales", "Sales"], ["expenses", "Expenses"], ["cod", "COD money"], ["dues", "Dues"]]
const RANGES = [["today", "Today"], ["7", "7 days"], ["30", "30 days"], ["this_month", "This month"]]
const CATEGORIES = ["Marketing & Ads", "Packaging", "Delivery", "Supplier Restock", "Rent & Utilities", "Salaries", "Software & Tech", "Other"]
const PAYOUT: Record<string, string> = { ready: "Paid, not marked", done: "Recorded", mismatch: "Amount differs", unknown: "No matching order" }

export default function Money({ tab, setTab, onBack, onOrder }: { tab: MoneyTab; setTab: (t: MoneyTab) => void; onBack: () => void; onOrder: (id: string) => void }) {
  const [range, setRange] = useState("30")
  const [data, setData] = useState<{ key: string; value: any } | null>(null)
  const [error, setError] = useState("")
  const [adding, setAdding] = useState(false)
  const [expense, setExpense] = useState({ category: CATEGORIES[0], amount: "", note: "" })
  const [pay, setPay] = useState<any>(null)
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("CASH")
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const key = tab === "sales" ? `sales:${range}` : tab

  const load = useCallback(() => {
    setError("")
    const path = tab === "sales" ? `/api/admin/reports?range=${range}` : tab === "expenses" ? "/api/admin/expenses" : tab === "cod" ? "/api/admin/cod" : "/api/app/dues"
    return api<any>(path).then((value) => setData({ key, value })).catch((e) => setError(e.message))
  }, [tab, range, key])
  useEffect(() => { load() }, [load])
  // an answer for another tab must not be drawn as this one
  const d = data?.key === key ? data.value : null

  async function send(done: string, work: () => Promise<unknown>) {
    setBusy(true)
    try {
      await work()
      toast(done)
      await load()
      return true
    } catch (e: any) {
      toast(e.message, true)
      return false
    } finally {
      setBusy(false)
    }
  }
  const confirm = (title: string, message: string, then: () => void) => Alert.alert(title, message, [{ text: "No" }, { text: "Yes", onPress: then }])
  const stat = (label: string, value: string, color = colors.ink) => (
    <View style={{ width: "50%", paddingVertical: 6 }}><T size={12} color={colors.muted}>{label}</T><T w="display" size={21} color={color}>{value}</T></View>
  )

  return (
    <View style={{ flex: 1 }}>
      <Header title="Money" onBack={onBack} />
      <View style={{ paddingTop: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 14, paddingBottom: 4 }}>
          {TABS.map(([t, label]) => <Chip key={t} title={label} on={tab === t} onPress={() => setTab(t)} />)}
        </ScrollView>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        {tab === "sales" && <View style={{ flexDirection: "row", gap: 8 }}>{RANGES.map(([v, label]) => <Chip key={v} title={label} on={range === v} onPress={() => setRange(v)} />)}</View>}
        {!!error && <Problem text={error} onRetry={load} />}
        {!d && !error && <Skeleton rows={3} height={110} />}

        {tab === "sales" && d && (() => {
          const s = d.summary, p = d.pnl, days = d.revenueData.slice(-14)
          const best = Math.max(1, ...days.map((x: any) => x.revenue))
          return (
            <>
              <Card style={{ flexDirection: "row", flexWrap: "wrap", gap: 0 }}>
                {stat("Sales", money(s.totalRevenue))}{stat("Orders", String(s.totalOrders))}
                {stat("Average order", money(s.averageOrderValue))}{stat("Estimated profit", money(p.netProfit), p.netProfit < 0 ? colors.red : colors.green)}
                {stat("Cost of goods", money(p.cogs))}{stat("Expenses", money(p.expenses))}
              </Card>
              <T size={12} color={colors.muted}>Counts every order that is not cancelled. Profit is only as good as the cost prices entered.</T>
              {days.length > 1 && (
                <Card>
                  <T w="bold">By day</T>
                  {days.map((x: any) => (
                    <View key={x.date} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <T size={12} color={colors.muted} style={{ width: 48 }}>{x.date}</T>
                      <View style={{ flex: 1 }}><View style={{ height: 10, borderRadius: 6, backgroundColor: colors.blue, width: `${Math.max(2, (x.revenue / best) * 100)}%` }} /></View>
                      <T size={12} style={{ width: 66, textAlign: "right" }}>{money(x.revenue)}</T>
                    </View>
                  ))}
                </Card>
              )}
              {!!d.topProducts.length && (
                <Card>
                  <T w="bold">Best sellers</T>
                  {d.topProducts.slice(0, 8).map((x: any, i: number) => (
                    <View key={i} style={{ flexDirection: "row", gap: 8 }}><T style={{ flex: 1 }} numberOfLines={1}>{x.name}</T><T size={13} color={colors.muted}>{x.units} sold</T><T w="display">{money(x.revenue)}</T></View>
                  ))}
                </Card>
              )}
            </>
          )
        })()}

        {tab === "expenses" && d && (
          <>
            <Button title="Add expense" icon="plus" onPress={() => { setExpense({ category: CATEGORIES[0], amount: "", note: "" }); setAdding(true) }} />
            {!d.expenses.length && <Empty icon="credit-card" text="No expenses yet" />}
            {d.expenses.slice(0, 80).map((e: any) => (
              <Card key={e.id} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ flex: 1 }}><T w="bold">{e.category}</T><T size={13} color={colors.muted}>{day(e.date)}{e.note ? `, ${e.note}` : ""}</T></View>
                <T w="display">{money(Number(e.amount))}</T>
                <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${e.category} expense`} hitSlop={10} onPress={() => confirm("Delete this expense?", `${e.category}, ${money(Number(e.amount))}`, () => send("Deleted", () => api(`/api/admin/expenses/${e.id}`, "DELETE")))}><Icon name="trash-2" size={18} color={colors.muted} /></Pressable>
              </Card>
            ))}
          </>
        )}

        {tab === "cod" && d && (() => {
          const ready = d.rows.filter((r: any) => r.state === "ready")
          const owed = d.waiting.reduce((s: number, w: any) => s + w.amount, 0)
          return (
            <>
              <Card><T size={13} color={colors.muted}>Delivered, not yet in a Steadfast payout</T><T w="display" size={30}>{money(owed)}</T><T size={12} color={colors.muted}>Before courier fees. {d.waiting.length} {d.waiting.length === 1 ? "parcel" : "parcels"}.</T></Card>
              {ready.length > 0 && <Button title={`Mark ${ready.length} as paid`} icon="check" busy={busy} onPress={() => confirm(`Mark ${ready.length} orders as paid?`, "They are in a payout with a matching amount.", () => send("Marked paid", () => api("/api/admin/cod", "POST", { ids: ready.map((r: any) => r.orderId) })))} />}
              <T w="head" size={14} color={colors.muted}>Recent payouts</T>
              {!d.rows.length && <Empty icon="inbox" text="No payouts found" />}
              {d.rows.slice(0, 60).map((r: any, i: number) => (
                <Pressable key={i} accessibilityRole="button" disabled={!r.orderId} onPress={() => onOrder(r.orderId)}>
                  <Card style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <View style={{ flex: 1 }}><T w="bold">{r.orderNumber}</T>{r.state === "mismatch" && <T size={13} color={colors.red}>Expected {money(r.expected)}</T>}</View>
                    <T w="display">{money(r.amount)}</T>
                    <Tag tone={r.state === "done" ? "done" : r.state === "ready" ? "ok" : "bad"} text={PAYOUT[r.state]} />
                  </Card>
                </Pressable>
              ))}
            </>
          )
        })()}

        {tab === "dues" && d && (
          <>
            <Card><T size={13} color={colors.muted}>Still owed to you</T><T w="display" size={30}>{money(d.rows.reduce((s: number, r: any) => s + r.due, 0))}</T></Card>
            {!d.rows.length && <Empty icon="check-circle" text="Nothing is owed" />}
            {d.rows.map((r: any) => (
              <Card key={r.id}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T w="bold" style={{ flex: 1 }}>{r.name}</T><T w="display" color={colors.red}>{money(r.due)}</T></View>
                <T size={13} color={colors.muted}>{r.orderNumber}, {day(r.createdAt)}, of {money(r.total)}</T>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Button title="Call" icon="phone" tone="soft" onPress={() => Linking.openURL(`tel:${r.phone}`)} />
                  <Button title="Order" tone="plain" onPress={() => onOrder(r.id)} />
                  <Button title="Got money" style={{ flex: 1 }} onPress={() => { setPay(r); setAmount(String(r.due)); setMethod("CASH") }} />
                </View>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      <Sheet visible={adding} onClose={() => setAdding(false)} title="Add expense">
        <KeyboardAvoidingView behavior="padding" style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{CATEGORIES.map((c) => <Chip key={c} title={c} on={expense.category === c} onPress={() => setExpense((e) => ({ ...e, category: c }))} />)}</View>
          <Field label="Amount (৳)" keyboardType="number-pad" value={expense.amount} onChangeText={(t) => setExpense((e) => ({ ...e, amount: t.replace(/\D/g, "") }))} />
          <Field label="Note" value={expense.note} onChangeText={(note) => setExpense((e) => ({ ...e, note }))} />
          <Button title="Save expense" busy={busy} disabled={!Number(expense.amount)} onPress={async () => { if (await send("Expense added", () => api("/api/admin/expenses", "POST", { ...expense, amount: Number(expense.amount) }))) setAdding(false) }} />
        </KeyboardAvoidingView>
      </Sheet>
      <Sheet visible={!!pay} onClose={() => setPay(null)} title="Money received">
        <KeyboardAvoidingView behavior="padding" style={{ gap: 10 }}>
          <T color={colors.muted}>{pay?.name}, {pay?.orderNumber}</T>
          <Field label="Amount (৳)" keyboardType="number-pad" value={amount} onChangeText={(t) => setAmount(t.replace(/\D/g, ""))} />
          <View style={{ flexDirection: "row", gap: 8 }}>{[["CASH", "Cash"], ["BKASH", "bKash"], ["NAGAD", "Nagad"], ["BANK", "Bank"]].map(([v, label]) => <Chip key={v} title={label} on={method === v} onPress={() => setMethod(v)} />)}</View>
          <Button title={`Record ${money(Number(amount) || 0)}`} busy={busy} disabled={!Number(amount)} onPress={async () => { if (await send("Payment recorded", () => api(`/api/admin/orders/${pay.id}/payment`, "POST", { amount: Number(amount), method }))) setPay(null) }} />
        </KeyboardAvoidingView>
      </Sheet>
    </View>
  )
}
