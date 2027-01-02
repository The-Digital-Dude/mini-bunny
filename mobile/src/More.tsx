import { useState } from "react"
import { Image, Linking, Pressable, ScrollView, View } from "react-native"
import Constants from "expo-constants"
import * as Updates from "expo-updates"
import type { Me } from "../App"
import { API_URL } from "./config"
import type { InboxTab } from "./Inbox"
import { mode, setMode, type Mode } from "./theme"
import { Button, Card, Chip, colors, Header, Icon, IconName, T, useToast } from "./ui"

export type CatalogPage = "categories" | "bundles" | "giftCards" | "discounts" | "blog" | "messages"

export default function More({ me, onCarts, onTheme, onPage, alertProblem, onSignOut, onCustomers, onInbox, onStock, onMoney, onMarketing, onHomepage, onSettings }: { me: Me; onCarts: () => void; onTheme: () => void; onPage: (name: CatalogPage) => void; alertProblem: string; onSignOut: () => void; onCustomers: () => void; onInbox: (tab: InboxTab) => void; onStock: () => void; onMoney: () => void; onMarketing: () => void; onHomepage: () => void; onSettings: () => void }) {
  const toast = useToast()
  const [checking, setChecking] = useState(false)

  async function update() {
    if (checking || __DEV__ || !Updates.isEnabled) return
    setChecking(true)
    try {
      if ((await Updates.checkForUpdateAsync()).isAvailable) {
        await Updates.fetchUpdateAsync()
        await Updates.reloadAsync()
      } else toast("You have the latest version")
    } catch {
      toast("Could not check. Try again with internet.", true)
    }
    setChecking(false)
  }

  const row = (icon: IconName, title: string, sub: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 56 }, pressed && { opacity: 0.5 }]}>
      <Icon name={icon} />
      <View style={{ flex: 1 }}><T w="bold">{title}</T><T size={13} color={colors.muted}>{sub}</T></View>
      <Icon name="chevron-right" color={colors.muted} />
    </Pressable>
  )

  return (
    <View style={{ flex: 1 }}>
      <Header title="More" />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }}>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Image source={require("../assets/icon.png")} style={{ width: 52, height: 52, borderRadius: 16 }} />
          <View style={{ flex: 1 }}><T w="bold">{me.name || me.email}</T><T size={13} color={colors.muted}>{me.role === "ADMIN" ? "Admin" : "Staff"}</T></View>
        </Card>
        {me.role === "ADMIN" && (
          <Card style={{ gap: 4 }}>
            {row("bar-chart-2", "Money", "Sales, profit, expenses, COD and dues", onMoney)}
            {row("gift", "Marketing", "Coupons, flash sales, emails", onMarketing)}
            {row("layout", "Homepage", "Sections, banners, publish", onHomepage)}
            {row("package", "Stock", "Reorder, purchases, suppliers, history", onStock)}
            {row("users", "Customers", "History, notes, call or WhatsApp", onCustomers)}
            {row("inbox", "Inbox", "Messages and product questions", () => onInbox("messages"))}
            {row("shopping-cart", "Abandoned carts", "Call or WhatsApp people who did not order", onCarts)}
            {row("star", "Reviews", "Approve before they show in the shop", () => onInbox("reviews"))}
            {row("rotate-ccw", "Returns", "Approve, receive and refund", () => onInbox("returns"))}
            {row("grid", "Categories", "Names, photos, menu order", () => onPage("categories"))}
            {row("box", "Bundles", "Sets sold together", () => onPage("bundles"))}
            {row("percent", "Auto discounts", "Applied in the cart by itself", () => onPage("discounts"))}
            {row("credit-card", "Gift cards", "Create and approve", () => onPage("giftCards"))}
            {row("book-open", "Blog", "Write and publish posts", () => onPage("blog"))}
            {row("message-circle", "Message templates", "WhatsApp and SMS wording", () => onPage("messages"))}
            {row("settings", "Settings", "Shop, payments, delivery, staff", onSettings)}
          </Card>
        )}
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Icon name="moon" />
          <T w="bold" style={{ flex: 1 }}>Theme</T>
          {(["phone", "light", "dark"] as Mode[]).map((m) => (
            <Chip key={m} title={m === "phone" ? "Phone" : m === "light" ? "Light" : "Dark"} on={mode === m} onPress={() => { setMode(m); onTheme() }} />
          ))}
        </Card>
        <Card style={{ gap: 4 }}>
          {row("bell", "Alerts on this phone", alertProblem || "On", () => Linking.openSettings())}
          {me.role === "ADMIN" && row("globe", "Full website admin", "Reports, settings and everything else", () => Linking.openURL(`${API_URL}/admin`))}
          {row("refresh-cw", "App version", `${Constants.expoConfig?.version ?? ""}, tap to check for updates`, update)}
        </Card>
        <Button title="Sign out" icon="log-out" tone="danger" onPress={onSignOut} />
      </ScrollView>
    </View>
  )
}
