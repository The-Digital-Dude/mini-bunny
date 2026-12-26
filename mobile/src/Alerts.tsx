import { useCallback, useEffect, useState } from "react"
import { Pressable, RefreshControl, ScrollView, View } from "react-native"
import { api } from "./api"
import type { InboxTab } from "./Inbox"
import { Card, colors, day, Empty, Header, Icon, IconName, Problem, RoundButton, Skeleton, T, time, useToast } from "./ui"

type Row = { id: string; type: string; title: string; message: string; href: string; severity: string; readAt: string | null; createdAt: string }
const INBOX: Record<string, InboxTab> = { "/admin/contact": "messages", "/admin/reviews": "reviews", "/admin/returns": "returns", "/admin/qa": "questions" }
const ICONS: Record<string, IconName> = { order: "shopping-bag", courier: "truck", inventory: "tag", message: "message-circle", return: "rotate-ccw", cart: "shopping-cart", gift_card: "gift", stuck: "clock" }

export default function Alerts({ onBack, onOrder, onInbox }: { onBack: () => void; onOrder: (id: string) => void; onInbox: (tab: InboxTab) => void }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState("")
  const toast = useToast()

  const load = useCallback(() => {
    setError("")
    return api<{ rows: Row[] }>("/api/admin/notifications?history=1").then((r) => setRows(r.rows)).catch((e) => setError(e.message))
  }, [])
  useEffect(() => { load() }, [load])

  const readAll = () => api("/api/admin/notifications", "PATCH", { all: true }).then(load).then(() => toast("All marked as read")).catch((e) => toast(e.message, true))

  return (
    <View style={{ flex: 1 }}>
      <Header title="Alerts" onBack={onBack} action={rows?.some((r) => !r.readAt) ? <RoundButton icon="check-square" label="Mark all as read" onPress={readAll} /> : undefined} />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        {!!error && <Problem text={error} onRetry={load} />}
        {!rows ? !error && <Skeleton /> : !rows.length ? <Empty icon="bell" text="No alerts yet" /> : rows.map((r, i) => {
          const order = r.href.match(/^\/admin\/orders\/([A-Za-z0-9_-]+)$/)?.[1]
          const bad = r.severity === "danger"
          const inbox = INBOX[r.href.split("?")[0]]
          return (
            <View key={r.id} style={{ gap: 8 }}>
              {(i === 0 || day(r.createdAt) !== day(rows[i - 1].createdAt)) && <T w="head" size={13} color={colors.muted}>{day(r.createdAt)}</T>}
              <Pressable accessibilityRole="button" disabled={!order && !inbox} onPress={() => (order ? onOrder(order) : onInbox(inbox))}>
                <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: bad ? colors.softRed : colors.softBlue }}>
                    <Icon name={ICONS[r.type] ?? "bell"} size={20} color={bad ? colors.red : colors.navy} />
                  </View>
                  <View style={{ flex: 1 }}><T w={r.readAt ? "medium" : "bold"}>{r.title}</T><T size={13} color={colors.muted}>{r.message}</T></View>
                  <T size={12} color={colors.muted}>{time(r.createdAt)}</T>
                </Card>
              </Pressable>
            </View>
          )
        })}
      </ScrollView>
    </View>
  )
}
