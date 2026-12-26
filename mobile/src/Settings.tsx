import { useCallback, useEffect, useState } from "react"
import { Alert, KeyboardAvoidingView, Linking, ScrollView, Switch, View } from "react-native"
import { api } from "./api"
import { API_URL } from "./config"
import { Button, Card, Chip, colors, Field, Header, Problem, Skeleton, T, Tag, useToast } from "./ui"

export type SettingsTab = "shop" | "payments" | "delivery" | "staff"
const TABS: [SettingsTab, string][] = [["shop", "Shop"], ["payments", "Payments"], ["delivery", "Delivery"], ["staff", "Staff"]]
const METHODS = [["COD", "Cash on delivery"], ["BKASH", "bKash"], ["NAGAD", "Nagad"]]
type Zone = { id: string; name: string; districts: string; charge: number; freeShippingAbove: number | null; isActive: boolean; sortOrder: number }
type Data = { settings: Record<string, string>; zones: Zone[]; staff: { id: string; name: string | null; email: string; role: string }[]; me: string }
const digits = (t: string) => t.replace(/\D/g, "")

export default function Settings({ tab, setTab, onBack }: { tab: SettingsTab; setTab: (t: SettingsTab) => void; onBack: () => void }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState("")
  // only what was typed is saved, so nothing else on the website is overwritten
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [zones, setZones] = useState<Record<string, { charge: string; free: string }>>({})
  const [invite, setInvite] = useState({ email: "", role: "STAFF" })
  const [busy, setBusy] = useState("")
  const toast = useToast()

  const load = useCallback(() => {
    setError("")
    return api<Data>("/api/app/settings").then(setData).catch((e) => setError(e.message))
  }, [])
  useEffect(() => { load() }, [load])

  async function send(id: string, done: string, work: () => Promise<unknown>) {
    setBusy(id)
    try {
      await work()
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
  const value = (key: string, fallback = "") => edits[key] ?? data?.settings[key] ?? fallback
  const set = (key: string, v: string) => setEdits((e) => ({ ...e, [key]: v }))
  const methods = value("enabled_payment_methods") || "COD,BKASH,NAGAD"
  const input = (key: string, label: string, more: object = {}) => <Field label={label} value={value(key)} onChangeText={(t) => set(key, t)} {...more} />
  const toggle = (label: string, on: boolean, change: (v: boolean) => void) => (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
      <T style={{ flex: 1 }}>{label}</T>
      <Switch accessibilityLabel={label} value={on} onValueChange={change} trackColor={{ true: colors.blue, false: colors.line }} thumbColor="#fff" />
    </View>
  )
  const changed = Object.keys(edits).length > 0
  const save = (
    <Button title="Save changes" icon="check" disabled={!changed} busy={busy === "save"} onPress={async () => {
      if (await send("save", "Saved", () => api("/api/admin/settings", "PATCH", { settings: edits }))) setEdits({})
    }} />
  )

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Header title="Settings" onBack={onBack} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 14, paddingTop: 12 }}>
        {TABS.map(([t, label]) => <Chip key={t} title={label} on={tab === t} onPress={() => setTab(t)} />)}
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} keyboardShouldPersistTaps="handled">
        {!!error && <Problem text={error} onRetry={load} />}
        {!data && !error && <Skeleton rows={4} height={60} />}

        {data && tab === "shop" && (
          <>
            {input("store_name", "Shop name")}
            {input("store_tagline", "Tagline")}
            {input("support_phone", "Support phone", { keyboardType: "phone-pad" })}
            {input("support_email", "Support email", { keyboardType: "email-address", autoCapitalize: "none" })}
            {input("admin_notification_email", "New order alerts go to", { keyboardType: "email-address", autoCapitalize: "none" })}
            {input("social_facebook", "Facebook", { autoCapitalize: "none" })}
            {input("social_instagram", "Instagram", { autoCapitalize: "none" })}
            {input("social_tiktok", "TikTok", { autoCapitalize: "none" })}
            {save}
          </>
        )}

        {data && tab === "payments" && (
          <>
            <Card>
              {METHODS.map(([code, label]) => <View key={code}>{toggle(label, methods.includes(code), (on) => {
                const next = METHODS.map(([c]) => c).filter((c) => (c === code ? on : methods.includes(c)))
                if (!next.length) return toast("Keep at least one way to pay", true)
                set("enabled_payment_methods", next.join(","))
              })}</View>)}
            </Card>
            {input("bkash_merchant_number", "bKash merchant number", { keyboardType: "phone-pad" })}
            {input("nagad_merchant_number", "Nagad merchant number", { keyboardType: "phone-pad" })}
            <Card>{toggle("Ask a deposit on every cash on delivery order", value("cod_deposit_enabled") === "true", (on) => set("cod_deposit_enabled", String(on)))}</Card>
            {input("cod_deposit_amount", "Deposit amount (৳)", { keyboardType: "number-pad" })}
            {save}
          </>
        )}

        {data && tab === "delivery" && (
          <>
            {input("shipping_charge", "Delivery charge outside the areas below (৳)", { keyboardType: "number-pad" })}
            {input("free_shipping_above", "Free delivery from (৳), blank means 1,000", { keyboardType: "number-pad" })}
            <Card>{toggle("Add tax at checkout", value("tax_enabled") === "true", (on) => set("tax_enabled", String(on)))}</Card>
            {value("tax_enabled") === "true" && <>{input("tax_label", "Tax name")}{input("tax_rate", "Tax rate (%)", { keyboardType: "decimal-pad" })}</>}
            {save}
            {!!data.zones.length && <T w="head" size={14} color={colors.muted}>Delivery areas</T>}
            {data.zones.map((z) => {
              const form = zones[z.id] ?? { charge: String(z.charge), free: z.freeShippingAbove ? String(z.freeShippingAbove) : "" }
              const type = (v: Partial<typeof form>) => setZones((all) => ({ ...all, [z.id]: { ...form, ...v } }))
              const put = (done: string, more: Partial<Zone>) => send(z.id, done, () => api(`/api/admin/shipping-zones/${z.id}`, "PUT", { ...z, ...more }))
              return (
                <Card key={z.id}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><T w="bold" style={{ flex: 1 }}>{z.name}</T><Tag tone={z.isActive ? "ok" : "bad"} text={z.isActive ? "On" : "Off"} /></View>
                  <T size={13} color={colors.muted} numberOfLines={2}>{z.districts}</T>
                  <Field label="Charge (৳)" keyboardType="number-pad" value={form.charge} onChangeText={(t) => type({ charge: digits(t) })} />
                  <Field label="Free from (৳), blank for never" keyboardType="number-pad" value={form.free} onChangeText={(t) => type({ free: digits(t) })} />
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Button title={z.isActive ? "Turn off" : "Turn on"} tone="plain" onPress={() => confirm(z.isActive ? "Turn this area off?" : "Turn this area on?", z.name, () => put("Saved", { isActive: !z.isActive }))} />
                    <Button title="Save area" style={{ flex: 1 }} busy={busy === z.id} disabled={!zones[z.id] || !form.charge} onPress={async () => {
                      if (await put("Area saved", { charge: Number(form.charge), freeShippingAbove: Number(form.free) || null })) setZones(({ [z.id]: _, ...rest }) => rest)
                    }} />
                  </View>
                </Card>
              )
            })}
          </>
        )}

        {data && tab === "staff" && (
          <>
            {data.staff.map((s) => (
              <Card key={s.id}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={{ flex: 1 }}><T w="bold">{s.name || s.email}</T><T size={13} color={colors.muted}>{s.email}</T></View>
                  <Tag tone={s.role === "ADMIN" ? "new" : "ok"} text={s.role === "ADMIN" ? "Admin" : "Staff"} />
                </View>
                {/* you cannot lock yourself out */}
                {s.id !== data.me && (
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Button title={s.role === "ADMIN" ? "Make staff" : "Make admin"} tone="plain" style={{ flex: 1 }} busy={busy === s.id} onPress={() => confirm(s.role === "ADMIN" ? "Make them staff?" : "Make them an admin?", s.role === "ADMIN" ? `${s.email} will only see orders.` : `${s.email} will see and change everything.`, () => send(s.id, "Role changed", () => api(`/api/admin/settings/staff/${s.id}`, "PATCH", { role: s.role === "ADMIN" ? "STAFF" : "ADMIN" })))} />
                    <Button title="Remove" tone="danger" onPress={() => confirm("Remove their access?", s.email, () => send(s.id, "Removed", () => api(`/api/admin/settings/staff/${s.id}`, "DELETE")))} />
                  </View>
                )}
              </Card>
            ))}
            <Card>
              <T w="bold">Invite someone</T>
              <Field label="Their email" value={invite.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} onChangeText={(email) => setInvite((i) => ({ ...i, email: email.trim() }))} />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Chip title="Staff: orders only" on={invite.role === "STAFF"} onPress={() => setInvite((i) => ({ ...i, role: "STAFF" }))} />
                <Chip title="Admin: everything" on={invite.role === "ADMIN"} onPress={() => setInvite((i) => ({ ...i, role: "ADMIN" }))} />
              </View>
              <Button title="Send invite" icon="send" busy={busy === "invite"} disabled={!/^\S+@\S+\.\S+$/.test(invite.email)} onPress={() => confirm(`Invite ${invite.email}?`, invite.role === "ADMIN" ? "They will see and change everything." : "They will see orders.", async () => {
                if (await send("invite", "Invite sent", () => api("/api/admin/settings/staff", "POST", invite))) setInvite({ email: "", role: "STAFF" })
              })} />
            </Card>
          </>
        )}

        {data && <Button title="Payment keys, couriers and email on the website" icon="external-link" tone="plain" onPress={() => Linking.openURL(`${API_URL}/admin/settings`)} />}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
