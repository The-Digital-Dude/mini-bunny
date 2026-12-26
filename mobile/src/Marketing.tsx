import { useCallback, useEffect, useState } from "react"
import { Alert, Pressable, RefreshControl, ScrollView, View } from "react-native"
import { api } from "./api"
import { Button, Card, Chip, colors, day, Empty, Field, Header, Icon, money, Problem, Sheet, Skeleton, T, Tag, useToast } from "./ui"

export type MarketingTab = "coupons" | "flash" | "email"
const TABS: [MarketingTab, string][] = [["coupons", "Coupons"], ["flash", "Flash sales"], ["email", "Emails"]]
const PATH: Record<MarketingTab, string> = { coupons: "/api/admin/coupons", flash: "/api/admin/flash-sales", email: "/api/admin/campaigns" }
const off = (type: string, value: number) => (type === "PERCENTAGE" ? `${value}% off` : value ? `${money(value)} off` : "Buy and get free")
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString()
const html = (text: string) => text.split(/\n{2,}/).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>`).join("")
const blank = { code: "", name: "", subject: "", body: "", type: "PERCENTAGE", value: "", min: "", days: 7, categoryId: "" }

export default function Marketing({ tab, setTab, onBack }: { tab: MarketingTab; setTab: (t: MarketingTab) => void; onBack: () => void }) {
  const [data, setData] = useState<{ tab: MarketingTab; rows: any[] } | null>(null)
  const [extra, setExtra] = useState<{ subscribers: number; categories: { id: string; name: string }[] } | null>(null)
  const [error, setError] = useState("")
  const [form, setForm] = useState(blank)
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState("")
  const toast = useToast()

  const load = useCallback(() => {
    setError("")
    api<any>("/api/app/marketing").then(setExtra).catch((e) => setError(e.message))
    return api<any>(PATH[tab]).then((r) => setData({ tab, rows: r.coupons ?? r.sales ?? r.campaigns })).catch((e) => setError(e.message))
  }, [tab])
  useEffect(() => { load() }, [load])
  const rows = data?.tab === tab ? data.rows : null

  async function send(id: string, done: string, path: string, method: "POST" | "PATCH" | "DELETE", body?: object) {
    setBusy(id)
    try {
      await api(path, method, body)
      toast(done)
      await load()
      return true
    } catch (e: any) {
      toast(e.message, true)
      return false
    } finally {
      setBusy("")
    }
  }
  const confirm = (title: string, message: string, then: () => void) => Alert.alert(title, message, [{ text: "No" }, { text: "Yes", onPress: then }])
  const set = (v: Partial<typeof blank>) => setForm((f) => ({ ...f, ...v }))
  const bin = (label: string, path: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${label}`} hitSlop={10} onPress={() => confirm("Delete it?", label, () => send(label, "Deleted", path, "DELETE"))}><Icon name="trash-2" size={18} color={colors.muted} /></Pressable>
  )

  async function save() {
    const value = Number(form.value)
    const ok = tab === "coupons"
      ? await send("save", "Coupon created", PATH.coupons, "POST", { code: form.code.trim().toUpperCase(), type: form.type, value, minOrderAmount: Number(form.min) || null, expiresAt: form.days ? inDays(form.days) : null })
      : tab === "flash"
        ? await send("save", "Flash sale started", PATH.flash, "POST", { name: form.name.trim(), discountType: form.type, discountValue: value, scope: form.categoryId ? "CATEGORY" : "SITEWIDE", categoryId: form.categoryId || null, startsAt: new Date().toISOString(), endsAt: inDays(form.days) })
        : await send("save", "Draft saved", PATH.email, "POST", { name: form.subject.trim(), subject: form.subject.trim(), body: html(form.body.trim()) })
    if (ok) setAdding(false)
  }
  const ready = tab === "email" ? !!form.subject.trim() && !!form.body.trim()
    : Number(form.value) > 0 && (form.type !== "PERCENTAGE" || Number(form.value) <= 100) && !!(tab === "coupons" ? form.code.trim() : form.name.trim())

  return (
    <View style={{ flex: 1 }}>
      <Header title="Marketing" onBack={onBack} />
      <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 14, paddingTop: 12 }}>
        {TABS.map(([t, label]) => <Chip key={t} title={label} on={tab === t} onPress={() => setTab(t)} />)}
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        {!!error && <Problem text={error} onRetry={load} />}
        {!rows && !error && <Skeleton />}
        {rows && <Button title={tab === "coupons" ? "New coupon" : tab === "flash" ? "New flash sale" : "Write an email"} icon="plus" onPress={() => { setForm({ ...blank, days: tab === "flash" ? 3 : 7 }); setAdding(true) }} />}
        {rows && !rows.length && <Empty icon="gift" text="Nothing here yet" />}

        {tab === "coupons" && rows?.map((c) => (
          <Card key={c.id}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ flex: 1 }}><T w="display" size={18}>{c.code}</T><T size={13} color={colors.muted}>{off(c.type, Number(c.value))}{Number(c.minOrderAmount) ? `, over ${money(Number(c.minOrderAmount))}` : ""}{c.expiresAt ? `, until ${day(c.expiresAt)}` : ""}</T></View>
              <Tag tone={c.isActive ? "ok" : "bad"} text={c.isActive ? "On" : "Off"} />
              {bin(c.code, `${PATH.coupons}/${c.id}`)}
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button title={c.isActive ? "Turn off" : "Turn on"} tone="plain" style={{ flex: 1 }} busy={busy === c.id} onPress={() => send(c.id, "Saved", `${PATH.coupons}/${c.id}`, "PATCH", { isActive: !c.isActive })} />
              <Button title={c.showOnHome ? "Hide from home" : "Show on home"} tone="soft" style={{ flex: 1 }} onPress={() => send(c.id, "Saved", `${PATH.coupons}/${c.id}`, "PATCH", { showOnHome: !c.showOnHome })} />
            </View>
          </Card>
        ))}

        {tab === "flash" && rows?.map((s) => {
          const over = new Date(s.endsAt).getTime() < Date.now()
          return (
            <Card key={s.id}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ flex: 1 }}><T w="bold">{s.name}</T><T size={13} color={colors.muted}>{off(s.discountType, Number(s.discountValue))}, {s.category?.name ?? s.product?.name ?? "whole shop"}, until {day(s.endsAt)}</T></View>
                <Tag tone={over ? "bad" : s.isActive ? "ok" : "new"} text={over ? "Ended" : s.isActive ? "On" : "Paused"} />
                {bin(s.name, `${PATH.flash}/${s.id}`)}
              </View>
              {!over && <Button title={s.isActive ? "Pause" : "Resume"} tone="plain" busy={busy === s.id} onPress={() => send(s.id, "Saved", `${PATH.flash}/${s.id}`, "PATCH", { isActive: !s.isActive })} />}
            </Card>
          )
        })}

        {tab === "email" && rows && <T size={13} color={colors.muted}>{extra ? `${extra.subscribers} subscribers` : ""}</T>}
        {tab === "email" && rows?.map((c) => (
          <Card key={c.id}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ flex: 1 }}><T w="bold">{c.subject}</T><T size={13} color={colors.muted}>{c.status === "SENT" ? `Sent ${day(c.sentAt)} to ${c.recipientCount}` : `Draft, ${day(c.createdAt)}`}</T></View>
              {bin(c.subject, `${PATH.email}/${c.id}`)}
            </View>
            {c.status !== "SENT" && <Button title="Send to subscribers" icon="send" tone="soft" busy={busy === c.id} disabled={!extra?.subscribers} onPress={() => confirm(`Send to ${extra?.subscribers} people?`, "Once sent it cannot be taken back.", () => send(c.id, "Sent", `${PATH.email}/${c.id}`, "PATCH", { action: "send" }))} />}
          </Card>
        ))}
      </ScrollView>

      <Sheet visible={adding} onClose={() => setAdding(false)} title={tab === "coupons" ? "New coupon" : tab === "flash" ? "New flash sale" : "New email"}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
          {tab === "email" ? (
            <>
              <Field label="Subject" value={form.subject} onChangeText={(subject) => set({ subject })} />
              <Field label="Message" value={form.body} multiline numberOfLines={8} onChangeText={(body) => set({ body })} />
            </>
          ) : (
            <>
              {tab === "coupons" ? <Field label="Code" value={form.code} autoCapitalize="characters" autoCorrect={false} onChangeText={(code) => set({ code: code.replace(/\s/g, "") })} />
                : <Field label="Name" value={form.name} onChangeText={(name) => set({ name })} />}
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Chip title="Percent off" on={form.type === "PERCENTAGE"} onPress={() => set({ type: "PERCENTAGE" })} />
                <Chip title="Amount off (৳)" on={form.type === "FLAT"} onPress={() => set({ type: "FLAT" })} />
              </View>
              <Field label={form.type === "PERCENTAGE" ? "Percent" : "Amount (৳)"} value={form.value} keyboardType="number-pad" onChangeText={(t) => set({ value: t.replace(/\D/g, "") })} />
              {tab === "coupons" && <Field label="Smallest order (optional, ৳)" value={form.min} keyboardType="number-pad" onChangeText={(t) => set({ min: t.replace(/\D/g, "") })} />}
              <T w="bold">{tab === "flash" ? "Starts now, runs for" : "Expires after"}</T>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {(tab === "flash" ? [1, 3, 7, 14] : [0, 7, 30, 90]).map((d) => <Chip key={d} title={d ? `${d} ${d === 1 ? "day" : "days"}` : "Never"} on={form.days === d} onPress={() => set({ days: d })} />)}
              </View>
              {tab === "flash" && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  <Chip title="Whole shop" on={!form.categoryId} onPress={() => set({ categoryId: "" })} />
                  {extra?.categories.map((c) => <Chip key={c.id} title={c.name} on={form.categoryId === c.id} onPress={() => set({ categoryId: c.id })} />)}
                </View>
              )}
            </>
          )}
          <Button title={tab === "email" ? "Save draft" : tab === "flash" ? "Start sale" : "Create coupon"} busy={busy === "save"} disabled={!ready} onPress={save} />
        </ScrollView>
      </Sheet>
    </View>
  )
}
