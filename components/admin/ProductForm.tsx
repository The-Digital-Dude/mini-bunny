"use client"

import { uploadImage } from "@/lib/uploadImage"
import { IMAGE_HOSTS } from "@/lib/imageHosts.mjs"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { Button } from "@/components/admin/ui/Button"
import { Sections, showSection } from "@/components/admin/ui/Sections"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { useState, useRef, useCallback, useEffect } from "react"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useRouter } from "next/navigation"
import {
  PlusCircle, Trash2, X, Upload, Link as LinkIcon, Loader2,
  Package, Tag, Image as ImageIcon, Search, ChevronDown, Layers, FileText,
  Save, ArrowLeft, Eye, EyeOff, Star, StarOff
} from "lucide-react"
import { toast } from "sonner"

const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required"),
  description: z.string().nullish(),
  categoryId: z.string().min(1, "Category is required"),
  price: z.coerce.number().min(0, "Price must be positive"),
  comparePrice: z.preprocess(
    (v) => (v === "" || v === undefined || v === null || Number(v) === 0 ? null : v),
    z.coerce.number().positive().nullable()
  ),
  tags: z.string().nullish(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  seoTitle: z.string().nullish(),
  seoDescription: z.string().nullish(),
  seoKeywords: z.string().nullish(),
  videoUrl: z.string().nullish(),
  sizeChartImage: z.string().nullish(),
  variants: z.array(z.object({
    id: z.string().nullish(),
    size: z.string().min(1),
    color: z.string().min(1),
    colorHex: z.string().nullish(),
    sku: z.string().nullish(),
    stock: z.coerce.number().min(0),
    price: z.coerce.number().nullish(),
    comparePrice: z.preprocess(
      (v) => (v === "" || v === undefined || v === null || Number(v) === 0 ? null : v),
      z.coerce.number().positive().nullable()
    ),
  }))
})

// ─── Field helpers ────────────────────────────────────────────────────────────
// the label wraps its control, so clicking it focuses the input and screen readers name it
function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold text-foreground">{label}</span>
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      {children}
      {error && <span className="block text-xs font-semibold text-danger">{error}</span>}
    </label>
  )
}

const inputCls = "w-full h-10 rounded-lg border border-border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition placeholder:text-muted-foreground"
const textareaCls = "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition placeholder:text-muted-foreground resize-none"

// ─── Set Builder ──────────────────────────────────────────────────────────────
function SetBuilder({ productId }: { productId: string }) {
  const [companions, setCompanions] = useState<{ id: string; name: string; price: number; image?: string }[]>([])
  const [discountPct, setDiscountPct] = useState<string>("")
  const [search, setSearch] = useState("")
  const [suggestions, setSuggestions] = useState<{ id: string; name: string; price: number; image?: string }[]>([])
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    fetch(`/api/admin/products/bundle/${productId}`)
      .then(r => r.json())
      .then(d => {
        if (d.bundle) {
          setDiscountPct(d.bundle.discountPct ? String(d.bundle.discountPct) : "")
          setCompanions(d.bundle.items.map((item: any) => ({
            id: item.product.id, name: item.product.name,
            price: Number(item.product.price), image: item.product.images?.[0]?.url,
          })))
        }
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [productId])

  useEffect(() => {
    if (!search.trim()) { setSuggestions([]); return }
    const t = setTimeout(() => {
      fetch(`/api/admin/products?search=${encodeURIComponent(search)}`)
        .then(r => r.json())
        .then((d: any[]) => {
          const ids = new Set([productId, ...companions.map(c => c.id)])
          setSuggestions(d.filter(p => !ids.has(p.id)).slice(0, 6).map(p => ({
            id: p.id, name: p.name, price: Number(p.price), image: p.images?.[0]?.url,
          })))
        })
        .catch(() => {})
    }, 300)
    return () => clearTimeout(t)
  }, [search, companions, productId])

  const addCompanion = (p: { id: string; name: string; price: number; image?: string }) => {
    setCompanions(prev => [...prev, p]); setSearch(""); setSuggestions([])
  }
  const removeCompanion = (id: string) => setCompanions(prev => prev.filter(c => c.id !== id))

  const save = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/products/bundle/${productId}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discountPct: discountPct ? Number(discountPct) : null, companionProductIds: companions.map(c => c.id) }),
      })
      if (!res.ok) throw new Error("Failed")
      toast.success("Set bundle saved")
    } catch { toast.error("Failed to save set") }
    finally { setSaving(false) }
  }

  if (!loaded) return <p className="text-xs text-muted-foreground py-2">Loading…</p>

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground leading-relaxed">
        Add companion pieces (Matching Bib, Swaddle Blanket, Beanie, Booties, etc.) parents can optionally add when buying this product. Each piece keeps its own price and stock.
      </p>

      {/* Companion list */}
      <div className="space-y-2">
        {companions.map(c => (
          <div key={c.id} className="flex items-center gap-3 bg-secondary border border-border rounded-lg px-3 py-2">
            {c.image && <img src={c.image} alt={c.name} className="w-9 h-9 object-cover rounded-md shrink-0" />}
            <span className="text-sm font-medium flex-1 text-foreground">{c.name}</span>
            <span className="text-xs text-muted-foreground font-mono">৳{c.price.toLocaleString()}</span>
            <button type="button" aria-label={`Remove ${c.name}`} onClick={() => removeCompanion(c.id)} className="text-muted-foreground hover:text-danger transition-colors ml-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
        {companions.length === 0 && (
          <div className="border-2 border-dashed border-border rounded-lg px-4 py-6 text-center">
            <Layers className="w-6 h-6 text-muted-foreground mx-auto mb-1.5" />
            <p className="text-xs text-muted-foreground">No companion pieces yet</p>
          </div>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search product to add as a piece…" aria-label="Search product to add as a piece"
          className="w-full h-10 pl-9 pr-3 rounded-lg border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
        />
        {suggestions.length > 0 && (
          <div className="absolute z-10 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-lg divide-y divide-border max-h-48 overflow-y-auto">
            {suggestions.map(s => (
              <button type="button" key={s.id} onClick={() => addCompanion(s)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-secondary text-left">
                {s.image && <img src={s.image} alt={s.name} className="w-8 h-8 object-cover rounded-md shrink-0" />}
                <span className="flex-1 text-sm text-foreground">{s.name}</span>
                <span className="text-xs text-muted-foreground font-mono">৳{s.price.toLocaleString()}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Discount */}
      <div className="flex items-center gap-3 bg-muted rounded-lg px-3 py-2.5">
        <label className="text-xs font-semibold text-muted-foreground whitespace-nowrap">Bundle discount</label>
        <div className="flex items-center gap-1 flex-1">
          <input type="number" min="0" max="100" step="0.5" value={discountPct}
            onChange={e => setDiscountPct(e.target.value)} placeholder="0"
            className="w-20 h-8 rounded-md border border-border bg-card px-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-ring" />
          <span className="text-sm text-muted-foreground">%</span>
        </div>
        <span className="text-xs text-muted-foreground">off set total</span>
      </div>

      <button type="button" onClick={save} disabled={saving}
        className="w-full h-9 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
        Save Set Bundle
      </button>
    </div>
  )
}

// ─── Main form ────────────────────────────────────────────────────────────────
export default function ProductForm({ initialData, categories }: { initialData?: any; categories: any[] }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [images, setImages] = useState<{ url: string; alt: string }[]>(
    initialData?.images?.map((img: any) => ({ url: img.url, alt: img.alt || "" })) || []
  )
  const [newImageUrl, setNewImageUrl] = useState("")
  const [imagesChanged, setImagesChanged] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadingChartImage, setUploadingChartImage] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [dragImageIdx, setDragImageIdx] = useState<number | null>(null)
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const addImageUrl = () => {
    const url = newImageUrl.trim()
    if (!url) return
    // a picture from another website would not show in the shop
    let ok = url.startsWith("/")
    try { ok = ok || (new URL(url).protocol === "https:" && IMAGE_HOSTS.includes(new URL(url).hostname)) } catch {}
    if (!ok) { toast.error("Links from other websites do not show. Save the picture and upload it instead."); return }
    setImages([...images, { url, alt: "" }]); setNewImageUrl(""); setImagesChanged(true)
  }

  const uploadFile = useCallback(async (file: File) => {
    setUploading(true)
    try {
      const url = await uploadImage(file)
      setImagesChanged(true)
      setImages(prev => [...prev, { url, alt: file.name.replace(/\.[^.]+$/, "") }])
      toast.success("Image uploaded")
    } catch (e: any) { toast.error(e.message || "Upload failed") }
    finally { setUploading(false) }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false)
    Array.from(e.dataTransfer.files).forEach(uploadFile)
  }, [uploadFile])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    Array.from(e.target.files || []).forEach(uploadFile)
    e.target.value = ""
  }, [uploadFile])

  const { register, handleSubmit, control, watch, setValue, formState: { errors, isDirty } } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: initialData || {
      name: "", slug: "", description: "", categoryId: "", price: 0,
      tags: "", isActive: true, isFeatured: false,
      variants: [
        { size: "0-3M", color: "Pastel Blue", sku: "", stock: 10 },
        { size: "3-6M", color: "Pastel Blue", sku: "", stock: 10 },
        { size: "6-12M", color: "Pastel Blue", sku: "", stock: 10 }
      ]
    }
  })

  const { fields: variantFields, append: appendVariant, remove: removeVariant } = useFieldArray({ control, name: "variants" })

  const watchName = watch("name")
  const [slugEdited, setSlugEdited] = useState(false)
  useEffect(() => {
    if (!initialData && !slugEdited)
      setValue("slug", (watchName || "").toLowerCase().replace(/[\s_]+/g, "-").replace(/[^\w-]+/g, ""), { shouldValidate: true })
  }, [watchName, initialData, slugEdited, setValue])

  const unsaved = isDirty || imagesChanged
  useEffect(() => {
    if (!unsaved) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsaved])

  const leave = async () => {
    if (unsaved && !(await confirmDialog({ title: "Leave without saving?", description: "Your changes to this product will be lost.", confirmLabel: "Leave", cancelLabel: "Stay", tone: "danger" }))) return
    router.back()
  }

  const isActive = watch("isActive")
  const isFeatured = watch("isFeatured")

  const onInvalid = (errs: any) => {
    const fieldLabels: Record<string, string> = {
      name: "Product Name", slug: "Slug", categoryId: "Category",
      price: "Price", variants: "Variants",
    }
    const missing = Object.keys(errs)
      .filter(k => fieldLabels[k])
      .map(k => fieldLabels[k])
    // price and category are in the sidebar, which is always visible
    if (errs.name || errs.slug) showSection("general")
    else if (errs.variants) showSection("variants")
    const msg = missing.length ? `Required: ${missing.join(", ")}` : "Please fix validation errors"
    toast.error(msg)
  }

  const onSubmit = async (data: any) => {
    setLoading(true)
    try {
      const payload = { ...data, tags: data.tags || null, images }
      const url = initialData ? `/api/admin/products/${initialData.id}` : "/api/admin/products"
      const res = await fetch(url, { method: initialData ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || "Failed to save") }
      toast.success(initialData ? "Product updated" : "Product created")
      // an edited product returns to where it was in the list; a new one is at the top
      const back = initialData ? sessionStorage.getItem("mb-products-list") : ""
      router.push(back ? `/admin/products?${back}` : "/admin/products"); router.refresh()
    } catch (error: any) { toast.error(error.message || "Something went wrong") }
    finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate>
      <PageHeader
        title={initialData ? watch("name") || "Edit product" : "New product"}
        badge={<StatusBadge status={isActive ? "ACTIVE" : "INACTIVE"} label={isActive ? "Visible in shop" : "Hidden"} />}
        actions={<>
          <Button variant="secondary" onClick={leave}><ArrowLeft className="h-4 w-4" /> Back</Button>
          <Button type="submit" loading={loading}>{!loading && <Save className="h-4 w-4" />}{loading ? "Saving…" : "Save"}</Button>
        </>}
      />

      <div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left — main content */}
          <div className="lg:col-span-2 space-y-5">

            <Sections layout="tabs" label="Product sections" sections={[
              { id: "general", label: "Details", icon: Package, error: !!(errors.name || errors.slug), content: (
              <div className="bg-card rounded-2xl border border-border p-6 space-y-5">
                <Field label="Product Name" error={errors.name?.message as string}>
                  <input {...register("name")} className={inputCls} placeholder="e.g. Organic Cotton Bunny Romper" aria-label="e.g. Organic Cotton Bunny Romper" />
                </Field>
                <Field label="Web address" hint="The end of the product link; filled in from the name">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground shrink-0">/shop/</span>
                    <input {...register("slug")} onChange={e => { setSlugEdited(true); setValue("slug", e.target.value, { shouldValidate: true }) }}
                      className={`${inputCls} ${errors.slug ? "border-danger ring-1 ring-danger" : ""}`} placeholder="organic-cotton-bunny-romper" aria-label="organic-cotton-bunny-romper" />
                  </div>
                </Field>
                <Field label="Description">
                  <textarea {...register("description")} rows={4} className={textareaCls} placeholder="Describe the product — fabric, fit, age group, snaps…" aria-label="Describe the product — fabric, fit, age group, snaps" />
                </Field>
                <Field label="Tags" hint="Comma-separated for filtering and search">
                  <div className="relative">
                    <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <input {...register("tags")} className={`${inputCls} pl-8`} placeholder="romper, organic, cotton, baby, newborn" aria-label="romper, organic, cotton, baby, newborn" />
                  </div>
                </Field>

                {/* Adds the chosen age to the tags. Fabric, safety and care belong in the description. */}
                <Field label="Recommended age" hint="Added to the tags. Write fabric, safety and care details in the description.">
                      <select
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val) {
                            const cur = watch("tags") || "";
                            if (!cur.includes(val)) {
                              setValue("tags", cur ? `${cur}, ${val}` : val, { shouldDirty: true });
                            }
                          }
                        }}
                        className={inputCls}
                      >
                        <option value="">Select recommended age…</option>
                        <option value="0-3M">0-3 Months (Newborn)</option>
                        <option value="3-6M">3-6 Months (Infant)</option>
                        <option value="6-12M">6-12 Months (Crawler)</option>
                        <option value="12-18M">12-18 Months (First Steps)</option>
                        <option value="18-24M">18-24 Months (Toddler)</option>
                        <option value="2-3Y">2-3 Years (Pre-school)</option>
                        <option value="3-4Y">3-4 Years</option>
                        <option value="All Ages">All Ages / Universal</option>
                      </select>
                </Field>

              </div>
              ) },
              { id: "variants", label: "Sizes & stock", icon: Tag, error: !!errors.variants, content: (
              <div className="bg-card rounded-2xl border border-border p-5">
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div>
                      <label className="text-xs font-semibold text-foreground uppercase tracking-wide">Age & Sizing Variants</label>
                      <p className="text-xs text-muted-foreground">Add sizes & colors with respective stock in warehouse</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => appendVariant({ size: "0-3M", color: "Pastel Blue", sku: "", stock: 10 })}
                        className="flex items-center gap-1 text-xs font-medium text-bunny-blue hover:text-primary transition-colors">
                        <PlusCircle className="w-3.5 h-3.5" /> Add variant
                      </button>
                    </div>
                  </div>

                  {/* Baby Sizing Quick Presets */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-3 bg-muted p-2.5 rounded-xl border border-border">
                    <span className="text-xs font-semibold text-muted-foreground mr-1">Quick Baby Sizes:</span>
                    {["0-3M", "3-6M", "6-12M", "12-18M", "18-24M", "2-3Y", "3-4Y", "One Size"].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => appendVariant({ size: s, color: "Pastel Blue", sku: "", stock: 10 })}
                        className="px-2 py-1 bg-card hover:bg-secondary hover:text-bunny-blue border border-border text-xs font-medium rounded-md transition-colors shadow-xs"
                      >
                        + {s}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-border overflow-x-auto">
                   <div className="min-w-[720px]">
                    {/* Header */}
                    <div className="grid grid-cols-[1fr_1fr_36px_1fr_80px_80px_80px_36px] gap-0 bg-muted border-b border-border">
                      {["Age / Size", "Color", "Hex", "SKU", "Stock", "Price", "Was", ""].map((h, i) => (
                        <div key={i} className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{h}</div>
                      ))}
                    </div>

                    {variantFields.map((field, index) => (
                      <div key={field.id}
                        className="grid grid-cols-[1fr_1fr_36px_1fr_80px_80px_80px_36px] gap-0 border-b border-border last:border-b-0 hover:bg-muted/50 transition-colors">
                        <div className="p-1.5">
                          <input aria-label={`Variant ${index + 1} size`} {...register(`variants.${index}.size`)} placeholder="0-3M"
                            className="w-full h-8 rounded-md border border-border px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                        </div>
                        <div className="p-1.5">
                          <input aria-label={`Variant ${index + 1} colour`} {...register(`variants.${index}.color`)} placeholder="Sky Blue"
                            className="w-full h-8 rounded-md border border-border px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                        </div>
                        <div className="p-1.5">
                          <input type="color" aria-label={`Variant ${index + 1} colour swatch`} {...register(`variants.${index}.colorHex`)}
                            className="w-8 h-8 rounded-md border border-border cursor-pointer p-0.5" />
                        </div>
                        <div className="p-1.5">
                          <input aria-label={`Variant ${index + 1} SKU`} {...register(`variants.${index}.sku`)} placeholder="Auto"
                            className="w-full h-8 rounded-md border border-border px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                        </div>
                        <div className="p-1.5">
                          <input type="number" aria-label={`Variant ${index + 1} stock`} {...register(`variants.${index}.stock`)} placeholder="0"
                            className="w-full h-8 rounded-md border border-border px-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-ring" />
                        </div>
                        <div className="p-1.5">
                          <input type="number" step="0.01" aria-label={`Variant ${index + 1} price`} {...register(`variants.${index}.price`)} placeholder="—"
                            className="w-full h-8 rounded-md border border-border px-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-ring" />
                        </div>
                        <div className="p-1.5">
                          <input type="number" step="0.01" aria-label={`Variant ${index + 1} old price`} {...register(`variants.${index}.comparePrice`)} placeholder="—"
                            className="w-full h-8 rounded-md border border-border px-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-ring" />
                        </div>
                        <div className="p-1.5 flex items-center justify-center">
                          <button type="button" aria-label={`Remove variant ${index + 1}`} onClick={() => removeVariant(index)}
                            className="w-8 h-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-danger hover:bg-danger-soft transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {variantFields.length === 0 && (
                      <div className="py-8 text-center text-xs text-muted-foreground">No baby sizes yet — click one of the quick size presets above</div>
                    )}
                   </div>
                  </div>
                </div>
              </div>
              ) },
              { id: "media", label: "Photos", icon: ImageIcon, content: (
              <div className="bg-card rounded-2xl border border-border p-6 space-y-5">
                {/* Drop zone */}
                <div onDrop={handleDrop} onDragOver={e => { e.preventDefault(); setDragOver(true) }} onDragLeave={() => setDragOver(false)}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${dragOver ? "border-ring bg-secondary" : "border-border hover:border-border hover:bg-muted"}`}>
                  <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileInput} />
                  {uploading ? (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Loader2 className="w-8 h-8 animate-spin text-bunny-blue" />
                      <p className="text-sm font-medium">Uploading…</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-1">
                        <Upload className="w-5 h-5 text-bunny-blue" />
                      </div>
                      <p className="text-sm font-medium text-muted-foreground">Drop images here or click to browse</p>
                      <p className="text-xs text-muted-foreground">JPG, PNG, WEBP, AVIF · Max 5MB each</p>
                    </div>
                  )}
                </div>

                {/* Image grid */}
                {images.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {images.map((img, i) => (
                      <div key={i} draggable
                        onDragStart={() => setDragImageIdx(i)} onDragEnter={() => setDragOverIdx(i)}
                        onDragOver={e => e.preventDefault()}
                        onDragEnd={() => {
                          if (dragImageIdx !== null && dragOverIdx !== null && dragImageIdx !== dragOverIdx) {
                            const r = [...images]; const [m] = r.splice(dragImageIdx, 1); r.splice(dragOverIdx, 0, m); setImages(r); setImagesChanged(true)
                          }
                          setDragImageIdx(null); setDragOverIdx(null)
                        }}
                        className={`relative group rounded-xl overflow-hidden border aspect-square cursor-grab active:cursor-grabbing transition-all ${dragImageIdx === i ? "opacity-40 scale-95" : dragOverIdx === i ? "ring-2 ring-ring ring-offset-1" : "hover:shadow-md"}`}>
                        <img src={img.url} alt={img.alt || `Image ${i + 1}`} className="w-full h-full object-cover pointer-events-none" />
                        <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => { setImages(images.filter((_, idx) => idx !== i)); setImagesChanged(true) }}
                          className="absolute top-1.5 right-1.5 bg-black/60 text-white rounded-full p-2 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-danger">
                          <X className="w-3 h-3" />
                        </button>
                        {i === 0 && (
                          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent pt-4 pb-1.5 px-2">
                            <span className="text-xs font-bold text-white uppercase tracking-wider">Cover</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* URL fallback */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <input type="url" value={newImageUrl} onChange={e => setNewImageUrl(e.target.value)}
                      placeholder="Or paste an image URL" aria-label="Or paste an image URL"
                      className="w-full h-10 pl-9 pr-3 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent" />
                  </div>
                  <button type="button" onClick={addImageUrl}
                    className="px-4 h-10 bg-muted text-foreground text-sm font-medium rounded-lg hover:bg-border transition-colors whitespace-nowrap">
                    Add URL
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">First image is the cover photo. Drag to reorder.</p>
              </div>
              ) },
              { id: "seo", label: "SEO & video", icon: FileText, content: (
              <div className="bg-card rounded-2xl border border-border p-6 space-y-5">
                <Field label="Meta Title" hint="Defaults to product name if left blank">
                  <input {...register("seoTitle")} className={inputCls} placeholder="Product name for search engines" aria-label="Product name for search engines" />
                </Field>
                <Field label="Meta Description" hint="Shown below the link in search results">
                  <textarea {...register("seoDescription")} rows={3} className={textareaCls} placeholder="A short description for search engines…" aria-label="A short description for search engines" />
                </Field>
                <Field label="Meta Keywords">
                  <input {...register("seoKeywords")} className={inputCls} placeholder="romper, baby clothes, organic cotton, bangladesh" aria-label="romper, baby clothes, organic cotton, bangladesh" />
                </Field>
                <Field label="Product Video" hint="YouTube link or direct MP4 URL">
                  <input {...register("videoUrl")} className={inputCls} placeholder="https://youtube.com/watch?v=..." aria-label="https://youtube.com/watch?v=" />
                </Field>
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-foreground">Size chart image</p>
                  <p className="text-xs text-muted-foreground">Shown in the size guide; replaces the category chart.</p>
                  {watch("sizeChartImage") && (
                    <div className="relative w-40 h-24 rounded-xl overflow-hidden border border-border mb-2 group">
                      <img src={watch("sizeChartImage")} alt="Size chart" className="w-full h-full object-contain bg-muted" />
                      <button type="button" onClick={() => setValue("sizeChartImage", "", { shouldDirty: true })}
                        className="absolute top-1.5 right-1.5 bg-black/60 text-white rounded-full p-2 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-danger">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <label className={`flex items-center gap-2 h-10 px-4 rounded-lg border border-dashed border-border text-sm text-muted-foreground cursor-pointer hover:border-ring hover:text-bunny-blue hover:bg-secondary transition-colors w-fit ${uploadingChartImage ? "opacity-50 pointer-events-none" : ""}`}>
                    {uploadingChartImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    {uploadingChartImage ? "Uploading…" : "Upload chart image"}
                    <input type="file" accept="image/*" disabled={uploadingChartImage} className="hidden"
                      onChange={async e => {
                        const file = e.target.files?.[0]; if (!file) return
                        setUploadingChartImage(true)
                        try {
                          setValue("sizeChartImage", await uploadImage(file), { shouldDirty: true })
                        } catch (err: any) { toast.error(err.message || "Upload failed") }
                        finally { setUploadingChartImage(false); e.target.value = "" }
                      }} />
                  </label>
                </div>
              </div>
              ) },
              ...(initialData?.id ? [{ id: "set", label: "Matching set", icon: Layers, content: (
                <div className="bg-card rounded-2xl border border-border p-5">
                  <SetBuilder productId={initialData.id} />
                </div>
              ) }] : []),
            ]} />
          </div>

          {/* Right sidebar */}
          <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            {/* Pricing */}
            <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Pricing</h3>
              <Field label="Regular Price (৳)" error={errors.price?.message as string}>
                <input type="number" step="0.01" {...register("price")} className={`${inputCls} font-mono ${errors.price ? "border-danger ring-1 ring-danger" : ""}`} placeholder="0" />
              </Field>
              <Field label="Old price (৳)" hint="Strike-through price shown before sale">
                <input type="number" step="0.01" {...register("comparePrice")} className={`${inputCls} font-mono`} placeholder="0" />
              </Field>
            </div>

            {/* Category */}
            <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Organisation</h3>
              <Field label="Category" error={errors.categoryId?.message as string}>
                <div className="relative">
                  <select {...register("categoryId")} className={`${inputCls} appearance-none pr-8 ${errors.categoryId ? "border-danger ring-1 ring-danger" : ""}`}>
                    <option value="">Select category…</option>
                    {(() => {
                      const rootCats = categories.filter((c: any) => !c.parentId)
                      const childMap: Record<string, any[]> = {}
                      categories.forEach((c: any) => {
                        if (c.parentId) {
                          childMap[c.parentId] = childMap[c.parentId] || []
                          childMap[c.parentId].push(c)
                        }
                      })
                      if (rootCats.length === 0) {
                        return categories.map((c: any) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))
                      }
                      return rootCats.map((parent: any) => {
                        const children = childMap[parent.id] || []
                        if (children.length === 0) {
                          return <option key={parent.id} value={parent.id}>{parent.name}</option>
                        }
                        return (
                          <optgroup key={parent.id} label={`📁 ${parent.name}`}>
                            <option value={parent.id}>{parent.name} (Main Hub)</option>
                            {children.map((child: any) => (
                              <option key={child.id} value={child.id}>
                                &nbsp;&nbsp;&nbsp;&nbsp;↳ {child.name}
                              </option>
                            ))}
                          </optgroup>
                        )
                      })
                    })()}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </div>
              </Field>
            </div>

            {/* Status cards */}
            <div className="bg-card rounded-2xl border border-border p-5 space-y-3">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Visibility</h3>
              <button type="button" onClick={() => setValue("isActive", !isActive, { shouldDirty: true })}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all text-sm font-medium ${isActive ? "border-success-line bg-success-soft text-success" : "border-border bg-muted text-muted-foreground"}`}>
                <div className="flex items-center gap-2">
                  {isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  {isActive ? "Visible to customers" : "Hidden from store"}
                </div>
                <div className={`w-8 h-4 rounded-full transition-colors relative ${isActive ? "bg-success" : "bg-border"}`}>
                  <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-card shadow transition-all ${isActive ? "left-4" : "left-0.5"}`} />
                </div>
              </button>
              <button type="button" onClick={() => setValue("isFeatured", !isFeatured, { shouldDirty: true })}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all text-sm font-medium ${isFeatured ? "border-warning-line bg-warning-soft text-warning" : "border-border bg-muted text-muted-foreground"}`}>
                <div className="flex items-center gap-2">
                  {isFeatured ? <Star className="w-4 h-4 fill-current" /> : <StarOff className="w-4 h-4" />}
                  {isFeatured ? "Featured product" : "Not featured"}
                </div>
                <div className={`w-8 h-4 rounded-full transition-colors relative ${isFeatured ? "bg-warning" : "bg-border"}`}>
                  <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-card shadow transition-all ${isFeatured ? "left-4" : "left-0.5"}`} />
                </div>
              </button>
            </div>

            {/* Summary */}
            <div className="bg-primary rounded-2xl p-5 text-white space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-70">Summary</h3>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="opacity-70">Variants</span>
                  <span className="font-bold">{variantFields.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Images</span>
                  <span className="font-bold">{images.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Total stock</span>
                  <span className="font-bold">{variantFields.reduce((acc, _, i) => acc + (Number(watch(`variants.${i}.stock`)) || 0), 0)}</span>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full h-10 bg-card text-primary text-sm font-bold rounded-xl hover:bg-secondary transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {loading ? "Saving…" : "Save Product"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
