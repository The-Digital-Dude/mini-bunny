import { useEffect, useRef, useState } from "react"
import { Alert, Image, KeyboardAvoidingView, Linking, Pressable, ScrollView, View } from "react-native"
import { api, uploadPhoto } from "./api"
import { API_URL } from "./config"
import { choosePhotos } from "./photos"
import { useProducts } from "./useList"
import { Button, Card, Chip, colors, Field, Header, Icon, IconName, Problem, Search, Sheet, Skeleton, T, Tag, useToast } from "./ui"

type FieldDef = { key: string; label: string; type: string; options?: string[]; item?: FieldDef[] }
type Section = { id: string; type: string; hidden?: boolean; props: Record<string, any>; [k: string]: any }
type Data = { sections: Section[]; types: Record<string, { label: string; help: string; fields: FieldDef[]; defaults: Record<string, any> }>; categories: { slug: string; name: string }[]; productNames: Record<string, string>; unpublished: boolean; canUndo: boolean }

export default function HomeEditor({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState("")
  const [editing, setEditing] = useState("")
  const [adding, setAdding] = useState(false)
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const pending = useRef<Section[] | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  const load = () => { setError(""); return api<Data>("/api/app/home").then(setData).catch((e) => setError(e.message)) }
  // saves run one after another, so an older draft cannot land on top of a newer one
  const flush = () => {
    clearTimeout(timer.current)
    const sections = pending.current
    if (!sections) return queue.current
    pending.current = null
    queue.current = queue.current.then(() => api("/api/admin/home-layout", "PUT", sections))
      .then(() => setStatus("Draft saved"))
      .catch((e) => { pending.current ??= sections; setStatus("Draft not saved"); toast(e.message, true) })
    return queue.current
  }
  useEffect(() => { load(); return () => { flush() } }, [])

  function change(sections: Section[]) {
    setData((d) => d && { ...d, sections, unpublished: true })
    pending.current = sections
    setStatus("Saving draft…")
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, 1200)
  }
  const patch = (id: string, value: Partial<Section>) => change(data!.sections.map((s) => (s.id === id ? { ...s, ...value } : s)))
  function move(i: number, by: number) {
    const all = [...data!.sections]
    ;[all[i], all[i + by]] = [all[i + by], all[i]]
    change(all)
  }

  async function act(action: "publish" | "discard" | "undo", done: string) {
    setBusy(true)
    try {
      if (action === "publish") {
        await flush()
        if (pending.current) throw new Error("The draft is not saved yet")
      } else {
        clearTimeout(timer.current)
        pending.current = null
        await queue.current
      }
      await api("/api/admin/home-layout", "POST", { action })
      toast(done)
      setStatus("")
      await load()
    } catch (e: any) { toast(e.message, true) }
    setBusy(false)
  }
  const confirm = (title: string, message: string, then: () => void) => Alert.alert(title, message, [{ text: "No" }, { text: "Yes", onPress: then }])
  const open = data?.sections.find((s) => s.id === editing)
  const name = (s: Section) => s.props.heading || data!.categories.find((c) => c.slug === s.props.slug)?.name || ""
  const tool = (icon: IconName, label: string, onPress: () => void, off?: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} hitSlop={8} onPress={onPress} style={{ padding: 6, opacity: off ? 0.25 : 1 }}><Icon name={icon} size={20} color={colors.navy} /></Pressable>
  )

  return (
    <View style={{ flex: 1 }}>
      <Header title="Homepage" sub={status || (data?.unpublished ? "Unpublished changes" : "Up to date")} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }}>
        {!!error && <Problem text={error} onRetry={load} />}
        {!data && !error && <Skeleton rows={5} height={64} />}
        {data && (
          <>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button title="Publish" icon="upload-cloud" style={{ flex: 1 }} busy={busy} disabled={!data.unpublished} onPress={() => confirm("Publish the homepage?", "Shoppers will see it straight away.", () => act("publish", "Published"))} />
              <Button title="Preview" icon="eye" tone="plain" onPress={() => { flush(); Linking.openURL(`${API_URL}/preview/home`) }} />
            </View>
            {data.sections.map((s, i) => (
              <Card key={s.id} style={{ flexDirection: "row", alignItems: "center", gap: 6, opacity: s.hidden ? 0.55 : 1 }}>
                <Pressable accessibilityRole="button" onPress={() => setEditing(s.id)} style={{ flex: 1 }}>
                  <T w="bold">{data.types[s.type].label}</T>
                  <T size={13} color={colors.muted} numberOfLines={1}>{s.hidden ? "Hidden" : name(s) || "Tap to edit"}</T>
                </Pressable>
                {tool("arrow-up", "Move up", () => move(i, -1), i === 0)}
                {tool("arrow-down", "Move down", () => move(i, 1), i === data.sections.length - 1)}
                {tool(s.hidden ? "eye-off" : "eye", s.hidden ? "Show" : "Hide", () => patch(s.id, { hidden: !s.hidden }))}
              </Card>
            ))}
            <Button title="Add a section" icon="plus" tone="soft" onPress={() => setAdding(true)} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button title="Discard changes" tone="danger" style={{ flex: 1 }} disabled={!data.unpublished || busy} onPress={() => confirm("Discard the draft?", "It goes back to what shoppers see now.", () => act("discard", "Draft discarded"))} />
              <Button title="Undo publish" tone="plain" style={{ flex: 1 }} disabled={!data.canUndo || busy} onPress={() => confirm("Undo the last publish?", "Shoppers will see the page as it was before.", () => act("undo", "Undone"))} />
            </View>
          </>
        )}
      </ScrollView>

      <Sheet visible={adding} onClose={() => setAdding(false)} title="Add a section">
        <ScrollView contentContainerStyle={{ gap: 8 }}>
          {data && Object.entries(data.types).map(([type, t]) => (
            <Pressable key={type} accessibilityRole="button" onPress={() => {
              const section = { id: `${type}-${Math.random().toString(36).slice(2, 8)}`, type, props: JSON.parse(JSON.stringify(t.defaults)) }
              change([...data.sections, section])
              setAdding(false)
              setEditing(section.id)
            }}><Card><T w="bold">{t.label}</T><T size={13} color={colors.muted}>{t.help}</T></Card></Pressable>
          ))}
        </ScrollView>
      </Sheet>

      <Sheet visible={!!open} onClose={() => setEditing("")} title={open ? data!.types[open.type].label : ""}>
        {open && (
          <KeyboardAvoidingView behavior="padding" style={{ flexShrink: 1 }}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
              <T size={13} color={colors.muted}>{data!.types[open.type].help}</T>
              <Fields defs={data!.types[open.type].fields} values={open.props} data={data!} onChange={(props) => patch(open.id, { props })} />
              <Button title="Done" onPress={() => setEditing("")} />
              <Button title="Remove this section" tone="danger" onPress={() => confirm("Remove this section?", data!.types[open.type].label, () => { setEditing(""); change(data!.sections.filter((s) => s.id !== open.id)) })} />
            </ScrollView>
          </KeyboardAvoidingView>
        )}
      </Sheet>
    </View>
  )
}

/** One form for every kind of section, drawn from the website's own field list. */
function Fields({ defs, values, data, onChange }: { defs: FieldDef[]; values: Record<string, any>; data: Data; onChange: (v: Record<string, any>) => void }) {
  // an upload finishes later, so it must not put back the values it started with
  const latest = useRef(values)
  latest.current = values
  const set = (key: string, value: any) => onChange({ ...latest.current, [key]: value })
  return (
    <>
      {defs.map((f) => {
        const value = values[f.key]
        if (f.type === "image") return <Picture key={f.key} label={f.label} value={value} onChange={(url) => set(f.key, url)} />
        if (f.type === "select" || f.type === "category") {
          const options = f.type === "category" ? data.categories.map((c) => [c.slug, c.name]) : (f.options ?? []).map((o) => [o, o])
          return (
            <View key={f.key} style={{ gap: 6 }}>
              <T w="bold" size={13}>{f.label}</T>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{options.map(([v, label]) => <Chip key={v} title={label} on={value === v} onPress={() => set(f.key, v)} />)}</View>
            </View>
          )
        }
        if (f.type === "product") return <ProductPick key={f.key} label={f.label} value={value} data={data} onChange={(id) => set(f.key, id)} />
        if (f.type === "list") {
          const rows: any[] = value ?? []
          return (
            <View key={f.key} style={{ gap: 8 }}>
              <T w="bold">{f.label}</T>
              {rows.map((row, i) => (
                <Card key={i} style={{ backgroundColor: colors.paper, gap: 10 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Tag tone="new" text={`${i + 1}`} />
                    <Pressable accessibilityRole="button" accessibilityLabel={`Remove item ${i + 1}`} hitSlop={10} onPress={() => set(f.key, rows.filter((_, n) => n !== i))}><Icon name="trash-2" size={18} color={colors.muted} /></Pressable>
                  </View>
                  <Fields defs={f.item!} values={row} data={data} onChange={(next) => set(f.key, latest.current[f.key].map((r: any, n: number) => (n === i ? next : r)))} />
                </Card>
              ))}
              <Button title="Add one" icon="plus" tone="plain" onPress={() => set(f.key, [...rows, {}])} />
            </View>
          )
        }
        return <Field key={f.key} label={f.type === "datetime" ? `${f.label}, as 2026-12-31T23:00` : f.label} value={value ?? ""} multiline={f.type === "textarea"} onChangeText={(t) => set(f.key, t)} />
      })}
    </>
  )
}

function Picture({ label, value, onChange }: { label: string; value?: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  return (
    <View style={{ gap: 6 }}>
      <T w="bold" size={13}>{label}</T>
      {!!value && <Image source={{ uri: value.startsWith("/") ? API_URL + value : value }} style={{ width: "100%", height: 110, borderRadius: 14 }} resizeMode="cover" />}
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button title={value ? "Change picture" : "Choose picture"} icon="image" tone="soft" style={{ flex: 1 }} busy={busy} onPress={async () => {
          try {
            const [uri] = await choosePhotos()
            if (!uri) return
            setBusy(true)
            onChange(await uploadPhoto(uri))
          } catch (e: any) { toast(e.message, true) }
          setBusy(false)
        }} />
        {!!value && <Button title="Remove" tone="plain" onPress={() => onChange("")} />}
      </View>
    </View>
  )
}

function ProductPick({ label, value, data, onChange }: { label: string; value?: string; data: Data; onChange: (id: string) => void }) {
  const [picking, setPicking] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      <Button title={value ? data.productNames[value] ?? "Chosen product" : `Choose ${label.toLowerCase()}`} icon="tag" tone="plain" onPress={() => setPicking(!picking)} />
      {picking && <Finder onPick={(id, name) => { data.productNames[id] = name; onChange(id); setPicking(false) }} />}
    </View>
  )
}

function Finder({ onPick }: { onPick: (id: string, name: string) => void }) {
  const [query, setQuery] = useState("")
  const list = useProducts(query)
  return (
    <View style={{ gap: 6 }}>
      <Search value={query} onChange={setQuery} placeholder="Name or code" />
      {list.loading && !list.rows.length && <Skeleton rows={2} height={40} />}
      {list.rows.slice(0, 8).map((p) => <Pressable key={p.id} accessibilityRole="button" onPress={() => onPick(p.id, p.name)}><Card><T w="medium">{p.name}</T></Card></Pressable>)}
    </View>
  )
}
