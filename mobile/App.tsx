import { useEffect, useState } from "react"
import { ActivityIndicator, AppState, BackHandler, Pressable, StyleSheet, Text, View } from "react-native"
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context"
import { StatusBar } from "expo-status-bar"
import { api } from "./src/api"
import { supabase } from "./src/supabase"
import SignIn from "./src/SignIn"
import Orders from "./src/Orders"
import OrderDetail from "./src/OrderDetail"
import { Button, colors } from "./src/ui"

type Me = { name: string | null; email: string; role: "ADMIN" | "STAFF" }

export default function App() {
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [me, setMe] = useState<Me | null>(null)
  const [problem, setProblem] = useState("")
  const [refused, setRefused] = useState("")
  const [attempt, setAttempt] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const [reload, setReload] = useState(0)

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
    setReload((n) => n + 1)
  }

  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!open) return false
      close()
      return true
    })
    return () => back.remove()
  }, [open])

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
              {open ? (
                <Pressable accessibilityRole="button" onPress={close} style={styles.headerButton}><Text style={styles.link}>‹ Orders</Text></Pressable>
              ) : <Text style={styles.title}>Orders</Text>}
              <Pressable accessibilityRole="button" onPress={signOut} style={styles.headerButton}><Text style={styles.link}>Sign out</Text></Pressable>
            </View>
            {/* the list stays mounted so its place and filter are kept */}
            <View style={[{ flex: 1 }, open ? { display: "none" } : null]}><Orders onOpen={setOpen} reload={reload} /></View>
            {open && <OrderDetail id={open} admin={me.role === "ADMIN"} />}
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
})
