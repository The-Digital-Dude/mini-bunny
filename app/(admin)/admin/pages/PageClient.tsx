"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { Field } from "@/components/admin/ui/Field"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { controlClass } from "@/components/admin/ui/Field"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import Link from "next/link"
import { ExternalLink } from "lucide-react"

type Page = {
  id: string
  slug: string
  title: string
  content: string
  isPublished: boolean
  updatedAt: string
}

export function PageClient({ data }: { data: Page[] }) {
  const router = useRouter()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Page | null>(null)
  const [slug, setSlug] = useState("")
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [isPublished, setIsPublished] = useState(true)

  function openCreate() {
    setEditing(null)
    setSlug(""); setTitle(""); setContent(""); setIsPublished(true)
    setIsDialogOpen(true)
  }

  function openEdit(p: Page) {
    setEditing(p)
    setSlug(p.slug); setTitle(p.title); setContent(p.content); setIsPublished(p.isPublished)
    setIsDialogOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      const url = editing ? `/api/admin/pages/${editing.id}` : "/api/admin/pages"
      const method = editing ? "PATCH" : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, title, content, isPublished }),
      })
      if (res.ok) {
        toast.success(editing ? "Page updated" : "Page created")
        setIsDialogOpen(false)
        router.refresh()
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to save page")
      }
    } catch {
      toast.error("Error saving page")
    }
  }

  async function handleDelete(id: string, title: string) {
    if (!(await confirmDialog({ title: `Delete page "${title}"?`, description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/pages/${id}`, { method: "DELETE", success: "Page deleted", error: "Could not delete the page" })
    if (res.ok) router.refresh()
  }

  const pg = usePagination(data, 20)

  return (
    <div className="space-y-4">
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger render={<Button onClick={openCreate}>New Page</Button>} />
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Page" : "New Page"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-foreground">Web address (slug)</label>
                <Input
                  aria-label="Web address (slug)"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="faq"
                  disabled={!!editing}
                />
                <p className="text-xs text-muted-foreground mt-1">/pages/{slug || "your-slug"}</p>
              </div>
              <div>
                <Field label="Title">
                  <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Frequently Asked Questions" />
                </Field>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Content (HTML)</label>
              <textarea
                aria-label="Content (HTML)"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={12}
                className={`${controlClass} font-mono`}
                placeholder="<h2>Question</h2><p>Answer</p>"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
              Published (visible on the storefront)
            </label>
            <Button type="submit" className="w-full">{editing ? "Save Changes" : "Create Page"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <div className="rounded-md border bg-card">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>URL</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">No pages yet.</TableCell>
              </TableRow>
            ) : (
              pg.pageItems.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.title}</TableCell>
                  <TableCell data-label="URL">
                    <Link href={`/pages/${p.slug}`} target="_blank" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                      /pages/{p.slug} <ExternalLink className="h-3 w-3" />
                    </Link>
                  </TableCell>
                  <TableCell data-label="Status">
                    <StatusBadge status={p.isPublished ? "ACTIVE" : "DRAFT"} label={p.isPublished ? "Published" : "Draft"} />
                  </TableCell>
                  <TableCell data-label="Updated">{new Date(p.updatedAt).toLocaleDateString("en-BD")}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(p)}>Edit</Button>
                    <Button variant="destructive" size="sm" onClick={() => handleDelete(p.id, p.title)}>Delete</Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
