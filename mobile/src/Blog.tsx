import { useState } from "react"
import { Pressable, ScrollView, View } from "react-native"
import { api } from "./api"
import { ask, IconAction, Screen, slugify, Toggle, useRemote } from "./parts"
import PhotoRow from "./PhotoRow"
import { Button, Card, colors, day, Empty, Field, Sheet, T, Tag, useToast } from "./ui"

const PATH = "/api/admin/blog"
const html = (text: string) => text.split(/\n{2,}/).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>`).join("")
type Form = { id: string; title: string; excerpt: string; text: string; coverImage: string | null; isPublished: boolean; post: any }
const blank: Form = { id: "", title: "", excerpt: "", text: "", coverImage: null, isPublished: false, post: null }

export default function Blog({ onBack }: { onBack: () => void }) {
  const state = useRemote<any[]>(PATH)
  const [form, setForm] = useState<Form | null>(null)
  const toast = useToast()

  async function edit(id: string) {
    try {
      const post = await api<any>(`${PATH}/${id}`)
      setForm({ id, title: post.title, excerpt: post.excerpt ?? "", text: "", coverImage: post.coverImage, isPublished: post.isPublished, post })
    } catch (e: any) {
      toast(e.message, true)
    }
  }
  async function save() {
    if (!form) return
    const { id, post, text, ...changes } = form
    const ok = id
      // the writing itself is left as it was, so formatting made on the website survives
      ? await state.send("save", "Saved", `${PATH}/${id}`, "PUT", { ...post, ...changes })
      : await state.send("save", "Post saved", PATH, "POST", { ...changes, slug: slugify(changes.title), content: html(text.trim()) })
    if (ok) setForm(null)
  }

  return (
    <>
      <Screen title="Blog" onBack={onBack} state={state}>
        <Button title="New post" icon="plus" onPress={() => setForm(blank)} />
        {!state.data?.length && <Empty icon="book-open" text="No posts yet" />}
        {state.data?.map((p) => (
          <Card key={p.id}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Pressable accessibilityRole="button" style={{ flex: 1 }} onPress={() => edit(p.id)}>
                <T w="bold" numberOfLines={2}>{p.title}</T><T size={13} color={colors.muted}>{day(p.createdAt)}, tap to edit</T>
              </Pressable>
              <Tag tone={p.isPublished ? "done" : "new"} text={p.isPublished ? "Live" : "Draft"} />
              <IconAction icon="trash-2" label={`Delete ${p.title}`} onPress={() => ask("Delete post?", p.title, () => state.send(p.id, "Deleted", `${PATH}/${p.id}`, "DELETE"))} />
            </View>
          </Card>
        ))}
      </Screen>
      <Sheet visible={!!form} onClose={() => setForm(null)} title={form?.id ? "Edit post" : "New post"}>
        {form && (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
            <Field label="Title" value={form.title} onChangeText={(title) => setForm({ ...form, title })} />
            <Field label="Short summary" value={form.excerpt} multiline onChangeText={(excerpt) => setForm({ ...form, excerpt })} />
            {form.id ? <T size={13} color={colors.muted}>The writing is edited on the website.</T>
              : <Field label="Writing" value={form.text} multiline numberOfLines={8} onChangeText={(text) => setForm({ ...form, text })} />}
            <PhotoRow urls={form.coverImage ? [form.coverImage] : []} onAdd={(urls) => setForm((f) => f && { ...f, coverImage: urls[0] })} onRemove={() => setForm({ ...form, coverImage: null })} />
            <Toggle label="Show on the website" on={form.isPublished} change={(isPublished) => setForm({ ...form, isPublished })} />
            <Button title="Save" busy={state.busy === "save"} disabled={!form.title.trim() || (!form.id && !form.text.trim())} onPress={save} />
          </ScrollView>
        )}
      </Sheet>
    </>
  )
}
