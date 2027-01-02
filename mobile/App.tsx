import { useEffect, useState } from "react"
import { refreshTheme, themed } from "./src/theme"
import { ActivityIndicator, Appearance, AppState, BackHandler, KeyboardAvoidingView, Pressable, StyleSheet, View } from "react-native"
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context"
import { StatusBar } from "expo-status-bar"
import * as Updates from "expo-updates"
import { useFonts } from "expo-font"
import { HindSiliguri_400Regular, HindSiliguri_500Medium, HindSiliguri_700Bold } from "@expo-google-fonts/hind-siliguri"
import { Nunito_800ExtraBold, Nunito_900Black } from "@expo-google-fonts/nunito"
import { api } from "./src/api"
import { supabase } from "./src/supabase"
import { forgetPush, onAlertTap, registerPush } from "./src/push"
import SignIn from "./src/SignIn"
import Today from "./src/Today"
import Orders, { type OrderFilter } from "./src/Orders"
import OrderDetail from "./src/OrderDetail"
import NewOrder from "./src/NewOrder"
import Products from "./src/Products"
import ProductEdit from "./src/ProductEdit"
import ProductNew from "./src/ProductNew"
import Alerts from "./src/Alerts"
import More from "./src/More"
import Stock, { type PurchaseLine, type StockTab } from "./src/Stock"
import NewPurchase from "./src/NewPurchase"
import Money, { type MoneyTab } from "./src/Money"
import Marketing, { type MarketingTab } from "./src/Marketing"
import HomeEditor from "./src/HomeEditor"
import Settings, { type SettingsTab } from "./src/Settings"
import Categories from "./src/Categories"
import Bundles from "./src/Bundles"
import GiftCards from "./src/GiftCards"
import Discounts from "./src/Discounts"
import Blog from "./src/Blog"
import Messages from "./src/Messages"
import Customers from "./src/Customers"
import Customer from "./src/Customer"
import Inbox, { type InboxTab } from "./src/Inbox"
import Carts from "./src/Carts"
import Exchange, { type ExchangeItem } from "./src/Exchange"
import { Button, colors, Icon, IconName, T, ToastProvider } from "./src/ui"

export type Me = { name: string | null; email: string; role: "ADMIN" | "STAFF" }
type Tab = "today" | "orders" | "new" | "products" | "more"
type Page = { name: "order" | "product"; id: string } | { name: "alerts" | "newProduct" | "customers" | "stock" | "money" | "marketing" | "home" | "settings" | "categories" | "bundles" | "giftCards" | "discounts" | "blog" | "messages" } | { name: "purchase"; lines: PurchaseLine[] }
  | { name: "customer"; phone: string } | { name: "inbox"; tab: InboxTab } | { name: "carts" } | { name: "exchange"; orderId: string; items: ExchangeItem[] }
const TABS: [Tab, IconName, string][] = [["today", "home", "Today"], ["orders", "package", "Orders"], ["new", "plus", "New order"], ["products", "tag", "Products"], ["more", "menu", "More"]]

/** Fetches a newer version of the app, if one was published, and restarts into it. */
async function takeUpdate() {
  if (__DEV__ || !Updates.isEnabled) return
  try {
    if (!(await Updates.checkForUpdateAsync()).isAvailable) return
    await Updates.fetchUpdateAsync()
    await Updates.reloadAsync()
  } catch {
    // no signal: carry on with the version already on the phone
  }
}

export default function App() {
  const [fonts, fontError] = useFonts({ HindSiliguri_400Regular, HindSiliguri_500Medium, HindSiliguri_700Bold, Nunito_800ExtraBold, Nunito_900Black })
  // only at start-up, so nobody loses something half typed
  useEffect(() => { takeUpdate() }, [])
  // redrawn, not restarted, so nothing typed is lost when the theme changes
  const [, redraw] = useState(0)
  const themeChanged = () => { refreshTheme(); redraw((n) => n + 1) }
  useEffect(() => {
    const listener = Appearance.addChangeListener(themeChanged)
    return () => listener.remove()
  }, [])
  if (!fonts && !fontError) return <View style={[styles.centre, { backgroundColor: colors.navy }]} />
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <ToastProvider><Shell onTheme={themeChanged} /></ToastProvider>
    </SafeAreaProvider>
  )
}

function Shell({ onTheme }: { onTheme: () => void }) {
  const insets = useSafeAreaInsets()
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [me, setMe] = useState<Me | null>(null)
  const [problem, setProblem] = useState("")
  const [refused, setRefused] = useState("")
  const [attempt, setAttempt] = useState(0)
  const [tab, setTab] = useState<Tab>("today")
  const [pages, setPages] = useState<Page[]>([])
  const [reload, setReload] = useState(0)
  const [filter, setFilter] = useState<OrderFilter>({})
  const [productView, setProductView] = useState("")
  const [alertProblem, setAlertProblem] = useState("")
  const [stockTab, setStockTab] = useState<StockTab>("reorder")
  const [moneyTab, setMoneyTab] = useState<MoneyTab>("sales")
  const [marketingTab, setMarketingTab] = useState<MarketingTab>("coupons")
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("shop")
  const page = pages[pages.length - 1]

  const open = (p: Page) => setPages((all) => [...all, p])
  const back = () => { setPages((all) => all.slice(0, -1)); setReload((n) => n + 1) }
  const go = (t: Tab) => { setTab(t); setPages([]); setReload((n) => n + 1) }

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null))
    // tokens are only refreshed while the app is in front
    const app = AppState.addEventListener("change", (s) => (s === "active" ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()))
    return () => { data.subscription.unsubscribe(); app.remove() }
  }, [])

  useEffect(() => {
    setMe(null)
    setProblem("")
    setPages([])
    setTab("today")
    if (!userId) return
    api<Me>("/api/app/me").then(setMe).catch(async (e) => {
      if (/forbidden/i.test(e.message)) {
        setRefused("This account is not an admin or staff account.")
        await supabase.auth.signOut()
      } else setProblem(e.message)
    })
  }, [userId, attempt])

  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (pages.length) back()
      else if (tab !== "today") go("today")
      else return false
      return true
    })
    return () => listener.remove()
  }, [pages.length, tab])

  useEffect(() => {
    if (!me) return
    registerPush().then(setAlertProblem)
    return onAlertTap((orderId) => {
      setPages([orderId ? { name: "order", id: orderId } : { name: "alerts" }])
      setReload((n) => n + 1)
    })
  }, [me])

  const signOut = async () => { setRefused(""); await forgetPush(); await supabase.auth.signOut() }

  if (userId === null) return <SignIn message={refused} />
  if (!me) {
    return (
      <View style={[styles.centre, { backgroundColor: colors.paper }]}>
        {problem ? (
          <>
            <T color={colors.red} style={{ textAlign: "center" }}>{problem}</T>
            <Button title="Try again" onPress={() => setAttempt((n) => n + 1)} />
            <Button title="Sign out" tone="plain" onPress={signOut} />
          </>
        ) : <ActivityIndicator color={colors.navy} size="large" />}
      </View>
    )
  }

  const admin = me.role === "ADMIN"
  const tabs = admin ? TABS : TABS.filter(([t]) => t === "today" || t === "orders" || t === "more")
  const show = (t: Tab) => [{ flex: 1 }, tab !== t && { display: "none" as const }]

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.paper }}>
      {/* tabs stay mounted so lists keep their place and a half-typed order is not lost */}
      <View style={{ flex: 1, display: page ? "none" : "flex" }}>
        <View style={show("today")}>
          <Today admin={admin} reload={reload} onAlerts={() => open({ name: "alerts" })}
            onOrders={(f) => { setFilter(f); go("orders") }} onStock={() => { setProductView("low"); go("products") }}
            onNewOrder={() => go("new")} onNewProduct={() => open({ name: "newProduct" })} onInbox={() => open({ name: "inbox", tab: "messages" })}
            onMoney={(t) => { setMoneyTab(t); open({ name: "money" }) }} onProducts={() => { setProductView(""); go("products") }}
            onCarts={() => open({ name: "carts" })} onStockRoom={() => { setStockTab("reorder"); open({ name: "stock" }) }} onProduct={(id) => open({ name: "product", id })} />
        </View>
        <View style={show("orders")}><Orders filter={filter} setFilter={setFilter} reload={reload} onOpen={(id) => open({ name: "order", id })} /></View>
        {admin && <View style={show("new")}><NewOrder active={tab === "new" && !page} onDone={(id) => { go("orders"); open({ name: "order", id }) }} /></View>}
        {admin && <View style={show("products")}><Products view={productView} setView={setProductView} reload={reload} onOpen={(id) => open({ name: "product", id })} onNew={() => open({ name: "newProduct" })} /></View>}
        <View style={show("more")}><More me={me} onCarts={() => open({ name: "carts" })} onTheme={onTheme} onPage={(name) => open({ name })} alertProblem={alertProblem} onSignOut={signOut} onCustomers={() => open({ name: "customers" })} onStock={() => open({ name: "stock" })} onMoney={() => open({ name: "money" })} onMarketing={() => open({ name: "marketing" })} onHomepage={() => open({ name: "home" })} onSettings={() => open({ name: "settings" })} onInbox={(tab) => open({ name: "inbox", tab })} /></View>
      </View>

      {/* the order stays open underneath while an exchange is being made */}
      {page?.name === "order" && <OrderDetail key={page.id} id={page.id} admin={admin} onBack={back} onCustomer={(phone) => open({ name: "customer", phone })} onOrder={(id) => open({ name: "order", id })} onExchange={(orderId, items) => open({ name: "exchange", orderId, items })} />}
      {page?.name === "exchange" && <Exchange orderId={page.orderId} items={page.items} onBack={back} onDone={(id) => setPages((all) => [...all.slice(0, -1), { name: "order", id }])} />}
      {page?.name === "stock" && <Stock tab={stockTab} setTab={setStockTab} reload={reload} onBack={back} onPurchase={(lines) => open({ name: "purchase", lines })} />}
      {page?.name === "purchase" && <NewPurchase start={page.lines} onBack={back} onDone={() => { setStockTab("purchases"); back() }} />}
      {page?.name === "money" && <Money tab={moneyTab} setTab={setMoneyTab} onBack={back} onOrder={(id) => open({ name: "order", id })} />}
      {page?.name === "marketing" && <Marketing tab={marketingTab} setTab={setMarketingTab} onBack={back} />}
      {page?.name === "home" && <HomeEditor onBack={back} />}
      {page?.name === "settings" && <Settings tab={settingsTab} setTab={setSettingsTab} onBack={back} />}
      {page?.name === "categories" && <Categories onBack={back} />}
      {page?.name === "bundles" && <Bundles onBack={back} />}
      {page?.name === "giftCards" && <GiftCards onBack={back} />}
      {page?.name === "discounts" && <Discounts onBack={back} />}
      {page?.name === "blog" && <Blog onBack={back} />}
      {page?.name === "messages" && <Messages onBack={back} />}
      {page?.name === "customers" && <Customers onBack={back} onOpen={(phone) => open({ name: "customer", phone })} />}
      {page?.name === "customer" && <Customer key={page.phone} phone={page.phone} onBack={back} onOrder={(id) => open({ name: "order", id })} />}
      {page?.name === "carts" && <Carts onBack={back} />}
      {page?.name === "inbox" && <Inbox start={page.tab} onBack={back} onOrder={(id) => open({ name: "order", id })} />}
      {page?.name === "product" && <ProductEdit key={page.id} id={page.id} onBack={back} />}
      {page?.name === "newProduct" && <ProductNew onBack={back} onDone={(id) => setPages([{ name: "product", id }])} />}
      {page?.name === "alerts" && <Alerts onBack={back} onOrder={(id) => open({ name: "order", id })} onInbox={(tab) => open({ name: "inbox", tab })} />}

      {!page && (
        <View style={[styles.nav, { paddingBottom: insets.bottom + 6 }]}>
          {tabs.map(([t, icon, label]) => (
            <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => (t === tab ? setReload((n) => n + 1) : go(t))} style={styles.tab}>
              {t === "new" ? <View style={styles.fab}><Icon name={icon} size={24} color="#fff" /></View> : <Icon name={icon} color={tab === t ? colors.blue : colors.muted} />}
              <T w="medium" size={11} color={tab === t ? colors.blue : colors.muted}>{label}</T>
            </Pressable>
          ))}
        </View>
      )}
    </KeyboardAvoidingView>
  )
}

const styles = themed(() => StyleSheet.create({
  centre: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 14 },
  nav: { flexDirection: "row", alignItems: "flex-end", paddingTop: 5, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.line },
  tab: { flex: 1, alignItems: "center", gap: 2, minHeight: 44, justifyContent: "flex-end" },
  fab: { width: 44, height: 34, borderRadius: 12, backgroundColor: colors.blue, alignItems: "center", justifyContent: "center" },
}))
