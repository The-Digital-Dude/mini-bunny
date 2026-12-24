"use client"

import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Plus, Tag, Pencil, Trash2, Ruler, X, CornerDownRight, FolderPlus, Layers, ChevronUp, ChevronDown } from "lucide-react"
import Image from "next/image"
import ImagePicker from "@/components/admin/ImagePicker"

type Category = {
  id: string
  name: string
  slug: string
  description: string
  image: string
  parentId: string | null
  parentName: string | null
  children?: { id: string; name: string; slug: string }[]
  isActive: boolean
  showOnNavbar: boolean
  showOnHomepage: boolean
  sortOrder: number
  productCount: number
}

const emptyForm = (parentId: string | null = null) => ({
  name: "",
  slug: "",
  description: "",
  image: "",
  parentId: parentId,
  isActive: true,
  showOnNavbar: true,
  showOnHomepage: true,
  sortOrder: 0,
  after: "", // id of the category this one follows; empty means first
})

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
}

const DEFAULT_COLUMNS = ["Size", "Age", "Weight (kg)", "Length (cm)", "Chest (cm)"]

function emptySizeGuide() {
  return {
    unit: "cm",
    columns: DEFAULT_COLUMNS,
    rows: [
      ["0-3M", "0-3 Months", "3-5.5", "55-61", "40"],
      ["3-6M", "3-6 Months", "5.5-7.5", "61-67", "43"],
      ["6-12M", "6-12 Months", "7.5-9.5", "67-76", "46"],
      ["12-18M", "12-18 Months", "9.5-11.5", "76-83", "49"],
      ["1-3Y", "1-3 Years", "11.5-15", "83-98", "54"],
    ],
    notes: "",
  }
}

function SizeGuideEditor({ categoryId, onClose }: { categoryId: string; onClose: () => void }) {
  const [guide, setGuide] = useState(emptySizeGuide())
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch(`/api/admin/size-guide?categoryId=${categoryId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d && d.columns) {
          setGuide({
            unit: d.unit || "cm",
            columns: JSON.parse(d.columns),
            rows: JSON.parse(d.rows),
            notes: d.notes || "",
          })
        }
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [categoryId])

  const updateCell = (ri: number, ci: number, val: string) => {
    setGuide((g) => {
      const rows = g.rows.map((r, i) => (i === ri ? r.map((c, j) => (j === ci ? val : c)) : r))
      return { ...g, rows }
    })
  }

  const addRow = () => setGuide((g) => ({ ...g, rows: [...g.rows, g.columns.map(() => "")] }))
  const removeRow = (i: number) => setGuide((g) => ({ ...g, rows: g.rows.filter((_, ri) => ri !== i) }))

  async function save() {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/size-guide", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          unit: guide.unit,
          columns: JSON.stringify(guide.columns),
          rows: JSON.stringify(guide.rows),
          notes: guide.notes || null,
        }),
      })
      if (res.ok) {
        toast.success("Size guide saved")
        onClose()
      } else {
        toast.error("Failed to save size guide")
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium">Unit</label>
        <select
          aria-label="Unit"
          value={guide.unit}
          onChange={(e) => setGuide((g) => ({ ...g, unit: e.target.value }))}
          className="border border-input rounded-md px-2 py-1 text-sm bg-card"
        >
          <option value="cm">cm & kg</option>
          <option value="inches">inches & lbs</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              {guide.columns.map((col, ci) => (
                <th key={ci} className="border border-border px-2.5 py-1.5 text-left text-xs font-bold bg-muted text-foreground">
                  {col}
                </th>
              ))}
              <th className="border border-border px-2 py-1.5 w-8" />
            </tr>
          </thead>
          <tbody>
            {guide.rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci} className="border border-border p-0">
                    <input
                      value={cell}
                      onChange={(e) => updateCell(ri, ci, e.target.value)}
                      placeholder={ci === 0 ? "0-3M" : "e.g. 55-61"}
                      className="w-full px-2.5 py-1.5 text-xs focus:outline-none focus:bg-secondary min-w-[70px]"
                    />
                  </td>
                ))}
                <td className="border border-border px-1 text-center">
                  <button type="button" aria-label={`Remove row ${ri + 1}`} onClick={async () => { if (await confirmDialog({ title: "Remove this size row?", confirmLabel: "Remove", tone: "danger" })) removeRow(ri) }} className="text-muted-foreground hover:text-danger transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Button variant="outline" size="sm" onClick={addRow} className="gap-1 text-xs">
        <Plus className="w-3.5 h-3.5" /> Add Size Row
      </Button>

      <div>
        <label className="text-xs font-medium text-foreground">Parent Notes / Care Guidance</label>
        <Input
          value={guide.notes}
          onChange={(e) => setGuide((g) => ({ ...g, notes: e.target.value }))}
          placeholder="e.g. If between sizes, choose the larger size for growth room." aria-label="e.g. If between sizes, choose the larger size for growth room"
          className="mt-1 text-xs"
        />
      </div>

      <Button onClick={save} disabled={saving} className="w-full bg-[#1F74B2] hover:bg-[#3d7a9f] text-white">
        {saving ? "Saving..." : "Save Size Guide"}
      </Button>
    </div>
  )
}

export function CategoryClient({ data }: { data: Category[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [sizeGuideId, setSizeGuideId] = useState<string | null>(null)

  // Top-level parent categories available as parent choices
  const parentOptions = data.filter((c) => !c.parentId && c.id !== editingId)

  // categories sharing a parent, in the order the store shows them
  const siblingsOf = (parentId: string | null) =>
    data.filter((c) => (c.parentId || null) === parentId).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))

  async function saveOrder(ids: string[]) {
    const res = await fetch("/api/admin/categories/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    })
    if (!res.ok) toast.error("Failed to save the order")
    router.refresh()
  }

  function move(c: Category, step: -1 | 1) {
    const ids = siblingsOf(c.parentId || null).map((x) => x.id)
    const i = ids.indexOf(c.id)
    const j = i + step
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    saveOrder(ids)
  }

  function openAdd(parentId: string | null = null) {
    setEditingId(null)
    setForm({ ...emptyForm(parentId), after: siblingsOf(parentId).at(-1)?.id || "" })
    setError("")
    setOpen(true)
  }

  function openEdit(c: Category) {
    setEditingId(c.id)
    setForm({
      name: c.name,
      slug: c.slug,
      description: c.description || "",
      image: c.image || "",
      parentId: c.parentId || null,
      isActive: c.isActive,
      showOnNavbar: c.showOnNavbar,
      showOnHomepage: c.showOnHomepage,
      sortOrder: c.sortOrder,
      after: (() => {
        const siblings = siblingsOf(c.parentId || null)
        return siblings[siblings.findIndex((x) => x.id === c.id) - 1]?.id || ""
      })(),
    })
    setError("")
    setOpen(true)
  }

  function onNameChange(name: string) {
    setForm((f) => ({ ...f, name, slug: editingId ? f.slug : slugify(name) }))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!form.name.trim() || !form.slug.trim()) {
      setError("Name and Slug are required.")
      return
    }
    setSaving(true)
    try {
      const url = editingId ? `/api/admin/categories/${editingId}` : "/api/admin/categories"
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, after: undefined }),
      })
      if (res.ok) {
        const saved = await res.json()
        const ids = siblingsOf(form.parentId || null).map((x) => x.id).filter((id) => id !== saved.id)
        ids.splice(ids.indexOf(form.after) + 1, 0, saved.id)
        await saveOrder(ids)
        toast.success(editingId ? "Category updated" : "Category created")
        setOpen(false)
        router.refresh()
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to save")
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!(await confirmDialog({ title: `Delete the category ${data.find((c) => c.id === id)?.name ?? ""}?`, description: "Check its subcategories and products first. This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    setDeleting(id)
    try {
      const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" })
      if (res.ok) {
        toast.success("Category deleted")
        router.refresh()
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to delete")
      }
    } finally {
      setDeleting(null)
    }
  }

  async function toggleField(id: string, field: "isActive" | "showOnNavbar" | "showOnHomepage", value: boolean) {
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    })
    if (res.ok) router.refresh()
    else toast.error("Failed to update")
  }

  // Organize categories into hierarchical tree list
  const topLevelCategories = siblingsOf(null)
  const childCategories = data.filter((c) => !!c.parentId)

  const treeRows: { category: Category; isChild: boolean }[] = []
  topLevelCategories.forEach((parent) => {
    treeRows.push({ category: parent, isChild: false })
    const children = siblingsOf(parent.id)
    children.forEach((child) => {
      treeRows.push({ category: child, isChild: true })
    })
  })

  // Add any orphaned children (if parent was deleted or not top-level)
  childCategories
    .filter((c) => !topLevelCategories.some((p) => p.id === c.parentId))
    .forEach((orphan) => {
      treeRows.push({ category: orphan, isChild: true })
    })

  return (
    <div className="space-y-4">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-4 rounded-2xl border border-border">
        <div>
          <span className="text-xs font-bold text-bunny-blue uppercase tracking-wider">Hierarchy & Organization</span>
          <p className="text-xs text-muted-foreground mt-0.5">
            Create main categories and nest subcategories under them for clean navigation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => openAdd(null)} className="gap-1.5 bg-[#1F74B2] hover:bg-[#3d7a9f] text-white rounded-xl shadow-xs">
            <Plus className="h-4 w-4" /> Add Main Category
          </Button>
        </div>
      </div>

      {/* Size Guide Dialog */}
      <Dialog open={!!sizeGuideId} onOpenChange={(v) => !v && setSizeGuideId(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Ruler className="h-4 w-4 text-bunny-blue" /> Baby Sizing & Measurements Editor
            </DialogTitle>
          </DialogHeader>
          {sizeGuideId && <SizeGuideEditor categoryId={sizeGuideId} onClose={() => setSizeGuideId(null)} />}
        </DialogContent>
      </Dialog>

      {/* Create / Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-bunny-blue" /> {editingId ? "Edit Category" : form.parentId ? "New Subcategory" : "New Category"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 mt-2">
            {/* Parent Category Selection */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-foreground">Parent Category (Optional)</label>
              <select
                value={form.parentId || ""}
                onChange={(e) => {
                  const parentId = e.target.value || null
                  const last = siblingsOf(parentId).filter((x) => x.id !== editingId).at(-1)?.id || ""
                  setForm((f) => ({ ...f, parentId, after: last }))
                }}
                className="w-full mt-1.5 h-10 px-3 border border-border rounded-xl text-sm bg-card focus:outline-none focus:ring-2 focus:ring-[#1F74B2]"
              >
                <option value="">None (Top-Level Parent Category)</option>
                {parentOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    📁 {p.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground mt-1">
                Select a parent if this is a subcategory (e.g. "Kimono Rompers" under "Rompers & Onesies").
              </p>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-foreground">Name *</label>
              <Input
                value={form.name}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="e.g. Rompers & Onesies or Newborn Knots" aria-label="e.g. Rompers & Onesies or Newborn Knots"
                required
                className={`mt-1.5 rounded-xl ${error && !form.name.trim() ? "border-danger focus-visible:ring-danger" : ""}`}
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-foreground">Slug (URL Path) *</label>
              <Input
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                placeholder="rompers-onesies" aria-label="rompers-onesies"
                required
                className={`mt-1.5 rounded-xl ${error && !form.slug.trim() ? "border-danger focus-visible:ring-danger" : ""}`}
              />
              <p className="text-xs text-muted-foreground mt-1">Shop link: /shop?category={form.slug || "slug"}</p>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-foreground">Description</label>
              <Input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Optional short description for parent guide" aria-label="Optional short description for parent guide"
                className="mt-1.5 rounded-xl"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-foreground">Category Cover Photo</label>
              <div className="mt-1.5">
                <ImagePicker value={form.image} onChange={(url) => setForm((f) => ({ ...f, image: url }))} bucket="category-images" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-foreground">Position</label>
              <select
                value={form.after}
                onChange={(e) => setForm((f) => ({ ...f, after: e.target.value }))}
                className="w-full mt-1.5 h-10 px-3 border border-border rounded-xl text-sm bg-card focus:outline-none focus:ring-2 focus:ring-[#1F74B2]"
              >
                <option value="">First</option>
                {siblingsOf(form.parentId || null).filter((x) => x.id !== editingId).map((x, i, all) => (
                  <option key={x.id} value={x.id}>
                    After {x.name}{i === all.length - 1 ? " (last)" : ""}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground mt-1">You can also use the arrows in the list.</p>
            </div>

            <div className="grid grid-cols-3 gap-3 p-3 bg-muted rounded-xl border border-border">
              <div className="flex flex-col items-start gap-1.5">
                <label className="text-xs font-semibold text-foreground">Active</label>
                <Switch checked={form.isActive} onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))} />
              </div>
              <div className="flex flex-col items-start gap-1.5">
                <label className="text-xs font-semibold text-foreground">Show on Navbar</label>
                <Switch checked={form.showOnNavbar} onCheckedChange={(v) => setForm((f) => ({ ...f, showOnNavbar: v }))} />
              </div>
              <div className="flex flex-col items-start gap-1.5">
                <label className="text-xs font-semibold text-foreground">Show on Home</label>
                <Switch checked={form.showOnHomepage} onCheckedChange={(v) => setForm((f) => ({ ...f, showOnHomepage: v }))} />
              </div>
            </div>

            <Button type="submit" className="w-full bg-[#1F74B2] hover:bg-[#3d7a9f] text-white rounded-xl" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Save Changes" : form.parentId ? "Create Subcategory" : "Create Main Category"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        <Table className="admin-table-cards">
          <TableHeader className="bg-muted/80 text-xs font-semibold uppercase text-muted-foreground">
            <TableRow>
              <TableHead className="py-3.5 px-4">Category & Subcategories</TableHead>
              <TableHead className="py-3.5">Cover Image</TableHead>
              <TableHead className="py-3.5">Products</TableHead>
              <TableHead className="py-3.5">Active</TableHead>
              <TableHead className="py-3.5">In menu</TableHead>
              <TableHead className="py-3.5">Homepage</TableHead>
              <TableHead className="py-3.5 text-right px-4">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {treeRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-12 text-sm">
                  No categories yet — click "Add Main Category" to create your first baby boutique category.
                </TableCell>
              </TableRow>
            )}
            {treeRows.map(({ category: c, isChild }) => (
              <TableRow key={c.id} className={isChild ? "bg-secondary hover:bg-secondary" : "hover:bg-muted/50"}>
                <TableCell className="py-3.5 px-4">
                  <div className={`flex items-center gap-2 ${isChild ? "pl-6" : ""}`}>
                    <div className={`flex flex-col shrink-0`}>
                      {([-1, 1] as const).map((step) => {
                        const siblings = siblingsOf(c.parentId || null)
                        const i = siblings.findIndex((x) => x.id === c.id)
                        const Arrow = step === -1 ? ChevronUp : ChevronDown
                        return (
                          <button
                            key={step}
                            type="button"
                            aria-label={`Move ${c.name} ${step === -1 ? "up" : "down"}`}
                            disabled={step === -1 ? i === 0 : i === siblings.length - 1}
                            onClick={() => move(c, step)}
                            className="h-6 w-8 flex items-center justify-center text-muted-foreground hover:text-bunny-blue disabled:opacity-25"
                          >
                            <Arrow className="h-3.5 w-3.5" />
                          </button>
                        )
                      })}
                    </div>
                    {isChild ? (
                      <CornerDownRight className="w-4 h-4 text-bunny-blue shrink-0" />
                    ) : (
                      <Layers className="w-4 h-4 text-muted-foreground shrink-0" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold text-sm ${isChild ? "text-foreground" : "text-foreground"}`}>{c.name}</span>
                        {isChild ? (
                          <span className="text-xs font-medium bg-secondary text-primary px-2 py-0.5 rounded-full">
                            Sub of {c.parentName || "Parent"}
                          </span>
                        ) : c.children && c.children.length > 0 ? (
                          <span className="text-xs font-semibold bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                            {c.children.length} subcategories
                          </span>
                        ) : null}
                      </div>
                      <span className="text-xs text-muted-foreground font-mono">/shop?category={c.slug}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell data-label="Cover Image" className="py-3.5">
                  {c.image ? (
                    <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-border shadow-xs">
                      <Image src={c.image} alt={c.name} fill className="object-cover" unoptimized />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-xl border border-border flex items-center justify-center text-muted-foreground text-xs bg-muted">
                      {c.name.charAt(0)}
                    </div>
                  )}
                </TableCell>
                <TableCell data-label="Products" className="py-3.5">
                  <span className="text-xs font-bold text-foreground bg-muted px-2 py-1 rounded-lg">
                    {c.productCount}
                  </span>
                </TableCell>
                <TableCell data-label="Active" className="py-3.5">
                  <Switch aria-label={`${c.name} active`} checked={c.isActive} onCheckedChange={(v) => toggleField(c.id, "isActive", v)} />
                </TableCell>
                <TableCell data-label="In menu" className="py-3.5">
                  <Switch aria-label={`Show ${c.name} in menu`} checked={c.showOnNavbar} onCheckedChange={(v) => toggleField(c.id, "showOnNavbar", v)} />
                </TableCell>
                <TableCell data-label="Homepage" className="py-3.5">
                  <Switch aria-label={`Show ${c.name} on homepage`} checked={c.showOnHomepage} onCheckedChange={(v) => toggleField(c.id, "showOnHomepage", v)} />
                </TableCell>
                <TableCell className="py-3.5 text-right px-4">
                  <div className="flex items-center justify-end gap-1.5">
                    {!isChild && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openAdd(c.id)}
                        title="Add subcategory under this category"
                        className="h-8 text-xs font-semibold text-bunny-blue border-border hover:bg-secondary gap-1 rounded-lg"
                      >
                        <FolderPlus className="h-3.5 w-3.5" /> + Sub
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => setSizeGuideId(c.id)} title="Edit Size Guide" aria-label={`Size guide for ${c.name}`} className="h-10 w-10 p-0 rounded-xl">
                      <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openEdit(c)} title="Edit" aria-label={`Edit ${c.name}`} className="h-10 w-10 p-0 rounded-xl">
                      <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deleting === c.id}
                      onClick={() => handleDelete(c.id)}
                      title="Delete"
                      aria-label={`Delete ${c.name}`}
                      className="h-10 w-10 p-0 rounded-xl"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
