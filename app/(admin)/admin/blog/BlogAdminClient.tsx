"use client"

import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { Field, controlClass } from "@/components/admin/ui/Field"
import { DataTable } from "@/components/admin/ui/DataTable"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Plus, Pencil, Trash2, ExternalLink } from "lucide-react"
import ImagePicker from "@/components/admin/ImagePicker"

type Post = { id: string; title: string; slug: string; authorName: string; isPublished: boolean; createdAt: string; category: { name: string } | null }

const empty = { title: "", slug: "", excerpt: "", content: "", coverImage: "", authorName: "Admin", tags: "", isPublished: false, categoryId: "" }

export default function BlogAdminClient({ data }: { data: Post[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Post | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const pg = usePagination(data, 20)

  function openNew() { setEditing(null); setForm(empty); setOpen(true) }
  // the list has no body text, so the whole post is loaded before the form can be saved
  async function openEdit(p: Post) {
    setLoadingId(p.id)
    const res = await apiAction(`/api/admin/blog/${p.id}`, { method: "GET", error: "Could not open this post" })
    setLoadingId(null)
    if (!res.ok) return
    const d = res.data
    setEditing(p)
    setForm({ title: d.title, slug: d.slug, excerpt: d.excerpt ?? "", content: d.content ?? "", coverImage: d.coverImage ?? "", authorName: d.authorName ?? "", tags: d.tags ?? "", isPublished: d.isPublished, categoryId: d.categoryId ?? "" })
    setOpen(true)
  }

  function autoSlug(title: string) {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await apiAction(editing ? `/api/admin/blog/${editing.id}` : "/api/admin/blog", {
      method: editing ? "PUT" : "POST", body: form, success: editing ? "Post updated" : "Post created", error: "Could not save the post",
    })
    setSaving(false)
    if (!res.ok) return
    setOpen(false)
    router.refresh()
  }

  async function handleDelete(p: Post) {
    if (!(await confirmDialog({ title: `Delete "${p.title}"?`, description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/blog/${p.id}`, { method: "DELETE", success: "Post deleted", error: "Could not delete" })
    if (res.ok) router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" /> New Post</Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Post" : "New Blog Post"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 mt-2">
            <Field label="Title">
              <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value, slug: editing ? form.slug : autoSlug(e.target.value) })} required />
              </Field>
            <Field label="Web address (slug)">
              <Input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated from title" />
              </Field>
            <Field label="Short summary">
              <Input value={form.excerpt} onChange={e => setForm({ ...form, excerpt: e.target.value })} placeholder="Short description shown in listing..." />
              </Field>
            <div>
              <p className="text-sm font-semibold">Cover image</p>
              <div className="mt-1">
                <ImagePicker value={form.coverImage} onChange={(url) => setForm({ ...form, coverImage: url })} bucket="blog-images" />
              </div>
            </div>
            <Field label="Content (HTML)">
              <textarea rows={10} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} className={`${controlClass} font-mono resize-y`} required />
              </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Author">
                <Input value={form.authorName} onChange={e => setForm({ ...form, authorName: e.target.value })} />
              </Field>
              <Field label="Tags (comma-separated)">
                <Input value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} placeholder="fashion, tips, style" />
              </Field>
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="pub" checked={form.isPublished} onChange={e => setForm({ ...form, isPublished: e.target.checked })} className="w-4 h-4" />
              <label htmlFor="pub" className="text-sm font-medium">Published</label>
            </div>
            <Button type="submit" className="w-full" disabled={saving}>{saving ? "Saving..." : "Save Post"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <DataTable
        rows={pg.pageItems}
        rowKey={(p) => p.id}
        columns={[
          { key: "title", header: "Title", primary: true, cell: (p) => p.title },
          { key: "author", header: "Author", cell: (p) => p.authorName },
          { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.isPublished ? "ACTIVE" : "DRAFT"} label={p.isPublished ? "Published" : "Draft"} /> },
          { key: "date", header: "Date", cell: (p) => new Date(p.createdAt).toLocaleDateString() },
        ]}
        actions={(p) => (
          <>
            {p.isPublished && <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${p.title} in the shop`} className="inline-flex h-10 w-10 items-center justify-center rounded-xl hover:bg-muted"><ExternalLink className="h-4 w-4" /></a>}
            <Button variant="ghost" size="sm" aria-label={`Edit ${p.title}`} disabled={loadingId === p.id} onClick={() => openEdit(p)}><Pencil className="h-4 w-4" /></Button>
            <Button variant="ghost" size="sm" aria-label={`Delete ${p.title}`} onClick={() => handleDelete(p)}><Trash2 className="h-4 w-4 text-danger" /></Button>
          </>
        )}
        empty={{ title: "No posts yet", description: "Write your first post for the shop's blog." }}
      />
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
