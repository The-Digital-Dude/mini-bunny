import { useCallback, useEffect, useState, type ReactNode } from "react"
import { Alert, Pressable, RefreshControl, ScrollView, Switch, View } from "react-native"
import { api } from "./api"
import { colors, Header, Icon, Problem, Skeleton, T, useToast } from "./ui"

export const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `item-${Date.now()}`
export const ask = (title: string, message: string, then: () => void) => Alert.alert(title, message, [{ text: "No" }, { text: "Yes", onPress: then }])

/** Loads one thing from the website and saves changes to it. */
export function useRemote<R>(path: string) {
  const [data, setData] = useState<R | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState("")
  const toast = useToast()
  const load = useCallback(() => {
    setError("")
    return api<R>(path).then(setData).catch((e) => setError(e.message))
  }, [path])
  useEffect(() => { load() }, [load])
  async function send(key: string, done: string, to: string, method: "POST" | "PATCH" | "PUT" | "DELETE", body?: object) {
    setBusy(key)
    try {
      await api(to, method, body)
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
  return { data, error, busy, load, send }
}

export function Screen({ title, onBack, state, children }: { title: string; onBack: () => void; state: { data: unknown; error: string; load: () => void }; children: ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <Header title={title} onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 12, gap: 8 }} refreshControl={<RefreshControl refreshing={false} onRefresh={state.load} />}>
        {!!state.error && <Problem text={state.error} onRetry={state.load} />}
        {!state.data && !state.error && <Skeleton />}
        {!!state.data && children}
      </ScrollView>
    </View>
  )
}

export function Toggle({ label, on, change }: { label: string; on: boolean; change: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", minHeight: 40 }}>
      <T style={{ flex: 1 }}>{label}</T>
      <Switch accessibilityLabel={label} value={on} onValueChange={change} trackColor={{ true: colors.blue, false: colors.line }} thumbColor="#fff" />
    </View>
  )
}

export const IconAction = ({ icon, label, onPress }: { icon: "trash-2" | "edit-2" | "arrow-up" | "arrow-down"; label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={10} onPress={onPress} style={{ padding: 4 }}><Icon name={icon} size={18} color={colors.muted} /></Pressable>
)
