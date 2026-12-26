import { useEffect, useState } from "react"
import { ActivityIndicator, AppState, BackHandler, Pressable, StyleSheet, Text, View } from "react-native"
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context"
import { StatusBar } from "expo-status-bar"
import * as Updates from "expo-updates"
import { api } from "./src/api"
import { supabase } from "./src/supabase"
import SignIn from "./src/SignIn"
import Orders from "./src/Orders"
import OrderDetail from "./src/OrderDetail"
import NewOrder from "./src/NewOrder"
import Products from "./src/Products"
import ProductEdit from "./src/ProductEdit"
import ProductNew from "./src/ProductNew"
import { Button, colors } from "./src/ui"

type Me = { name: string | null; email: string; role: "ADMIN" | "STAFF" }
type Tab = "orders" | "new" | "products"
const TABS: [Tab, string][] = [["orders", "Orders"], ["new", "New order"], ["products", "Products"]]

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
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [me, setMe] = useState<Me | null>(null)
  const [problem, setProblem] = useState("")
  const [refused, setRefused] = useState("")
  const [attempt, setAttempt] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [tab, setTab] = useState<Tab>("orders")
  // an open product id, or "new" for the add-product screen
  const [product, setProduct] = useState<string | null>(null)

  // only at start-up, so nobody loses something half typed
  useEffect(() => { takeUpdate() }, [])

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null))
    // tokens are only refreshed while the app is in front
    const app = AppState.addEventListener("change", (s) => (s === "active" ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()))
    return () => { data.subscription.unsubscribe(); app.remove() }
  }, [])

  useEffect(() => {
    setMe(null)
    setProblem("")
    setOpen(null)
    setProduct(null)
    setTab("orders")
    if (!userId) return
    api<Me>("/api/app/me").then(setMe).catch(async (e) => {
      if (/forbidden/i.test(e.message)) {
        setRefused("This account is not an admin or staff account.")
        await supabase.auth.signOut()
      } else setProblem(e.message)
    })
  }, [userId, attempt])

  const close = () => {
    setOpen(null)
    setProduct(null)
    setReload((n) => n + 1)
  }

  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!open && !product) return false
      close()
      return true
    })
    return () => back.remove()
  }, [open, product])

  const signOut = () => { setRefused(""); supabase.auth.signOut() }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        {userId === null ? (
          <SignIn message={refused} />
        ) : !me ? (
          <View style={styles.centre}>
            {problem ? (
              <>
                <Text style={{ color: colors.red, textAlign: "center" }}>{problem}</Text>
                <Button title="Try again" onPress={() => setAttempt((n) => n + 1)} />
                <Button title="Sign out" tone="plain" onPress={signOut} />
              </>
            ) : <ActivityIndicator color={colors.navy} size="large" />}
          </View>
        ) : (
          <>
            <View style={styles.header}>
              {open || product ? (
                <Pressable accessibilityRole="button" onPress={close} style={styles.headerButton}><Text style={styles.link}>‹ Back</Text></Pressable>
              ) : <Text style={styles.title}>{TABS.find(([t]) => t === tab)![1]}</Text>}
              <Pressable accessibilityRole="button" onPress={signOut} style={styles.headerButton}><Text style={styles.link}>Sign out</Text></Pressable>
            </View>
            {/* screens stay mounted so lists keep their place and a half-typed order is not lost */}
            <View style={[{ flex: 1 }, open || product ? { display: "none" } : null]}>
              <View style={[{ flex: 1 }, tab !== "orders" ? { display: "none" } : null]}><Orders onOpen={setOpen} reload={reload} /></View>
              {me.role === "ADMIN" && (
                <>
                  <View style={[{ flex: 1 }, tab !== "new" ? { display: "none" } : null]}><NewOrder onDone={(id) => { setReload((n) => n + 1); setTab("orders"); setOpen(id) }} /></View>
                  {tab === "products" && <Products onOpen={setProduct} onNew={() => setProduct("new")} reload={reload} />}
                </>
              )}
            </View>
            {open && <OrderDetail id={open} admin={me.role === "ADMIN"} />}
            {product === "new" ? <ProductNew onDone={(id) => setProduct(id)} /> : product ? <ProductEdit key={product} id={product} /> : null}
            {me.role === "ADMIN" && !open && !product && (
              <View style={styles.tabs}>
                {TABS.map(([t, label]) => (
                  <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)} style={styles.tab}>
                    <Text style={{ fontWeight: "700", color: tab === t ? colors.navy : colors.muted }}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  centre: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 14 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 4 },
  headerButton: { minHeight: 44, justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "800", color: colors.navy },
  link: { color: colors.blue, fontWeight: "700" },
  tabs: { flexDirection: "row", borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  tab: { flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center" },
})
