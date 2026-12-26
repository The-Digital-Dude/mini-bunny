import { useState } from "react"
import { Image, Linking, Pressable, ScrollView, View } from "react-native"
import Constants from "expo-constants"
import * as Updates from "expo-updates"
import type { Me } from "../App"
import { API_URL } from "./config"
import type { InboxTab } from "./Inbox"
import { Button, Card, colors, Header, Icon, IconName, T, useToast } from "./ui"

export default function More({ me, alertProblem, onSignOut, onCustomers, onInbox, onStock, onMoney, onMarketing, onHomepage, onSettings }: { me: Me; alertProblem: string; onSignOut: () => void; onCustomers: () => void; onInbox: (tab: InboxTab) => void; onStock: () => void; onMoney: () => void; onMarketing: () => void; onHomepage: () => void; onSettings: () => void }) {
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
            {row("star", "Reviews", "Approve before they show in the shop", () => onInbox("reviews"))}
            {row("rotate-ccw", "Returns", "Approve, receive and refund", () => onInbox("returns"))}
            {row("settings", "Settings", "Shop, payments, delivery, staff", onSettings)}
          </Card>
        )}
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
