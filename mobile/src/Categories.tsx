import { useState } from "react"
import { Pressable, ScrollView, View } from "react-native"
import { IconAction, Screen, slugify, Toggle, useRemote } from "./parts"
import PhotoRow from "./PhotoRow"
import { Button, Card, colors, Field, Sheet, T, Tag } from "./ui"

type Category = { id: string; name: string; parentId: string | null; image: string | null; isActive: boolean; showOnNavbar: boolean; showOnHomepage: boolean; _count: { products: number } }
const PATH = "/api/admin/categories"
const blank = { id: "", name: "", parentId: null as string | null, image: null as string | null, isActive: true, showOnNavbar: true, showOnHomepage: true }

export default function Categories({ onBack }: { onBack: () => void }) {
  const state = useRemote<Category[]>(PATH)
  const [form, setForm] = useState<typeof blank | null>(null)
  const all = state.data ?? []
  const siblings = (parent: string | null) => all.filter((c) => (c.parentId ?? null) === parent)

  function move(c: Category, by: number) {
    const ids = siblings(c.parentId).map((s) => s.id)
    const from = ids.indexOf(c.id), to = from + by
    if (to < 0 || to >= ids.length) return
    ids.splice(to, 0, ...ids.splice(from, 1))
    state.send("move", "Order saved", `${PATH}/reorder`, "POST", { ids })
  }
  async function save() {
    if (!form) return
    const { id, ...body } = form
    const ok = id
      ? await state.send("save", "Saved", `${PATH}/${id}`, "PATCH", body)
      : await state.send("save", "Category added", PATH, "POST", { ...body, name: body.name.trim(), slug: slugify(body.name), sortOrder: siblings(body.parentId).length })
    if (ok) setForm(null)
  }
  const row = (c: Category, child?: boolean) => (
    <Card key={c.id} style={child ? { marginLeft: 20 } : undefined}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${c.name}`} style={{ flex: 1 }} onPress={() => setForm({ id: c.id, name: c.name, parentId: c.parentId, image: c.image, isActive: c.isActive, showOnNavbar: c.showOnNavbar, showOnHomepage: c.showOnHomepage })}>
          <T w="bold">{c.name}</T><T size={13} color={colors.muted}>{c._count.products} products, tap to edit</T>
        </Pressable>
        {!c.isActive && <Tag tone="bad" text="Hidden" />}
        <IconAction icon="arrow-up" label={`Move ${c.name} up`} onPress={() => move(c, -1)} />
        <IconAction icon="arrow-down" label={`Move ${c.name} down`} onPress={() => move(c, 1)} />
      </View>
    </Card>
  )

  return (
    <>
      <Screen title="Categories" onBack={onBack} state={state}>
        <Button title="New category" icon="plus" onPress={() => setForm(blank)} />
        {siblings(null).flatMap((c) => [row(c), ...siblings(c.id).map((s) => row(s, true))])}
      </Screen>
      <Sheet visible={!!form} onClose={() => setForm(null)} title={form?.id ? "Edit category" : "New category"}>
        {form && (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
            <Field label="Name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
            {!form.id && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {[{ id: null, name: "Main category" }, ...siblings(null)].map((p) => (
                  <Button key={p.id ?? "top"} title={p.name} tone={form.parentId === p.id ? "primary" : "plain"} onPress={() => setForm({ ...form, parentId: p.id })} />
                ))}
              </ScrollView>
            )}
            <PhotoRow urls={form.image ? [form.image] : []} onAdd={(urls) => setForm((f) => f && { ...f, image: urls[0] })} onRemove={() => setForm({ ...form, image: null })} />
            <Toggle label="Visible in shop" on={form.isActive} change={(isActive) => setForm({ ...form, isActive })} />
            <Toggle label="In the top menu" on={form.showOnNavbar} change={(showOnNavbar) => setForm({ ...form, showOnNavbar })} />
            <Toggle label="On the homepage" on={form.showOnHomepage} change={(showOnHomepage) => setForm({ ...form, showOnHomepage })} />
            <Button title="Save" busy={state.busy === "save"} disabled={!form.name.trim()} onPress={save} />
          </ScrollView>
        )}
      </Sheet>
    </>
  )
}
