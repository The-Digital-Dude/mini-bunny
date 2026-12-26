import { useCallback, useEffect, useState } from "react"
import { Alert, Image, KeyboardAvoidingView, Linking, Pressable, RefreshControl, ScrollView, View } from "react-native"
import { api } from "./api"
import { Button, Card, Chip, colors, Empty, Field, Header, money, Problem, Skeleton, T, Tag, useToast, when } from "./ui"

type Data = {
  messages: { id: string; name: string; email: string; subject: string | null; message: string; isRead: boolean; isReplied: boolean; createdAt: string }[]
  questions: { id: string; name: string | null; product: string; question: string; createdAt: string }[]
  reviews: { id: string; name: string | null; product: string; rating: number; comment: string | null; photos: string[]; createdAt: string }[]
  returns: { id: string; orderId: string; orderNumber: string; name: string; phone: string; reason: string; note: string | null; status: string; createdAt: string; adminNote: string | null; refundAmount: number | null; items: string }[]
}
export type InboxTab = keyof Data
const TABS: [InboxTab, string][] = [["messages", "Messages"], ["questions", "Questions"], ["reviews", "Reviews"], ["returns", "Returns"]]
const RETURN_STATUS: Record<string, string> = { PENDING: "New", APPROVED: "Approved", RECEIVED: "Parcel received" }

export default function Inbox({ start, onBack, onOrder }: { start: InboxTab; onBack: () => void; onOrder: (id: string) => void }) {
  const [tab, setTab] = useState<InboxTab>(start)
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState("")
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [refunds, setRefunds] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState("")
  const toast = useToast()

  const load = useCallback(() => {
    setError("")
    return api<Data>("/api/app/inbox").then(setData).catch((e) => setError(e.message))
  }, [])
  useEffect(() => { load() }, [load])

  async function act(id: string, done: string, path: string, method: "PATCH" | "DELETE", body?: object) {
    setBusy(id)
    try {
      await api(path, method, body)
      toast(done)
      await load()
    } catch (e: any) { toast(e.message, true) }
    setBusy("")
  }
  const confirm = (title: string, message: string, then: () => void) => Alert.alert(title, message, [{ text: "No" }, { text: "Yes", onPress: then }])

  // the server replaces note and amount together, so both are always sent
  const moveReturn = (r: Data["returns"][number], status: string, title: string, message: string) => confirm(title, message, () =>
    act(r.id, "Return updated", `/api/admin/returns/${r.id}`, "PATCH", { status, adminNote: r.adminNote, refundAmount: Number(refunds[r.id] ?? r.refundAmount ?? 0) || null }))

  const waiting = (t: InboxTab) => (t === "messages" ? data?.messages.filter((m) => !m.isReplied).length : data?.[t].length) ?? 0

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Header title="Inbox" onBack={onBack} />
      <View style={{ paddingTop: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 14, paddingBottom: 4 }}>
          {TABS.map(([t, label]) => <Chip key={t} title={waiting(t) ? `${label} ${waiting(t)}` : label} on={tab === t} onPress={() => setTab(t)} />)}
        </ScrollView>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        {!!error && <Problem text={error} onRetry={load} />}
        {!data ? !error && <Skeleton /> : !data[tab].length ? <Empty icon="inbox" text="Nothing waiting here" /> : null}

        {tab === "messages" && data?.messages.map((m) => (
          <Card key={m.id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}><T w="bold" style={{ flex: 1 }}>{m.name}</T>{m.isReplied ? <Tag tone="done" text="Replied" /> : <Tag tone="new" text="Waiting" />}</View>
            {!!m.subject && <T w="medium">{m.subject}</T>}
            <T selectable>{m.message}</T>
            <T size={12} color={colors.muted}>{m.email}, {when(m.createdAt)}</T>
            {!m.isReplied && (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button title="Email" icon="mail" tone="soft" style={{ flex: 1 }} onPress={() => Linking.openURL(`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "your message"}`)}`)} />
                <Button title="Mark replied" tone="plain" style={{ flex: 1 }} busy={busy === m.id} onPress={() => act(m.id, "Marked as replied", `/api/admin/contact/${m.id}`, "PATCH", { action: "markReplied" })} />
              </View>
            )}
          </Card>
        ))}

        {tab === "questions" && data?.questions.map((q) => (
          <Card key={q.id}>
            <T size={13} color={colors.muted}>{q.name || "A shopper"} about {q.product}, {when(q.createdAt)}</T>
            <T w="bold">{q.question}</T>
            <Field label="Your answer" value={answers[q.id] ?? ""} onChangeText={(t) => setAnswers((a) => ({ ...a, [q.id]: t }))} multiline />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button title="Delete" tone="danger" onPress={() => confirm("Delete this question?", "It cannot be brought back.", () => act(q.id, "Deleted", `/api/admin/qa/${q.id}`, "DELETE"))} />
              <Button title="Publish answer" style={{ flex: 1 }} busy={busy === q.id} disabled={!answers[q.id]?.trim()} onPress={() => act(q.id, "Answer published", `/api/admin/qa/${q.id}`, "PATCH", { answer: answers[q.id].trim(), isPublished: true })} />
            </View>
          </Card>
        ))}

        {tab === "reviews" && data?.reviews.map((r) => (
          <Card key={r.id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T w="bold">{r.name || "Customer"}</T><T w="head" color={colors.blue}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</T></View>
            <T size={13} color={colors.muted}>{r.product}, {when(r.createdAt)}</T>
            {!!r.comment && <T>{r.comment}</T>}
            {!!r.photos.length && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{r.photos.map((u) => <Pressable key={u} accessibilityLabel="Open photo" onPress={() => Linking.openURL(u)}><Image source={{ uri: u }} style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: colors.fur }} /></Pressable>)}</View>}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button title="Delete" tone="danger" onPress={() => confirm("Delete this review?", "It cannot be brought back.", () => act(r.id, "Review deleted", `/api/admin/reviews/${r.id}`, "PATCH", { action: "delete" }))} />
              <Button title="Show in shop" icon="check" style={{ flex: 1 }} busy={busy === r.id} onPress={() => act(r.id, "Review published", `/api/admin/reviews/${r.id}`, "PATCH", { action: "approve" })} />
            </View>
          </Card>
        ))}

        {tab === "returns" && data?.returns.map((r) => (
          <Card key={r.id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}><T w="bold" style={{ flex: 1 }}>{r.name}</T><Tag tone={r.status === "PENDING" ? "new" : "ok"} text={RETURN_STATUS[r.status] ?? r.status} /></View>
            <T size={13} color={colors.muted}>{r.orderNumber}, {when(r.createdAt)}</T>
            <T>{r.items}</T>
            <T w="medium">{r.reason}</T>
            {!!r.note && <T size={13} color={colors.muted}>{r.note}</T>}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button title="Call" icon="phone" tone="soft" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${r.phone}`)} />
              <Button title="Open order" tone="soft" style={{ flex: 1 }} onPress={() => onOrder(r.orderId)} />
            </View>
            {r.status === "PENDING" && (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button title="Reject" tone="danger" onPress={() => moveReturn(r, "REJECTED", "Reject this return?", "The customer is emailed.")} />
                <Button title="Approve" style={{ flex: 1 }} busy={busy === r.id} onPress={() => moveReturn(r, "APPROVED", "Approve this return?", "The customer is emailed.")} />
              </View>
            )}
            {r.status === "APPROVED" && <Button title="Parcel is back" busy={busy === r.id} onPress={() => moveReturn(r, "RECEIVED", "Has the parcel arrived?", "The customer is emailed.")} />}
            {r.status === "RECEIVED" && (
              <>
                <Field label="Refund amount (৳)" keyboardType="number-pad" value={refunds[r.id] ?? (r.refundAmount ? String(r.refundAmount) : "")} onChangeText={(t) => setRefunds((x) => ({ ...x, [r.id]: t.replace(/\D/g, "") }))} />
                <Button title="Mark refunded" busy={busy === r.id} disabled={!Number(refunds[r.id] ?? r.refundAmount)}
                  onPress={() => moveReturn(r, "REFUNDED", `Refunded ${money(Number(refunds[r.id] ?? r.refundAmount))}?`, "Send the money first. The customer is emailed.")} />
              </>
            )}
          </Card>
        ))}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
