"use client"

import { Button } from "@/components/admin/ui/Button"
import { apiAction } from "@/components/admin/ui/apiAction"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { useState, useRef, useTransition, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader"
import { StatCard } from "@/components/admin/ui/StatCard"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { EmptyState } from "@/components/admin/ui/EmptyState"
import AdminPagination from "@/components/admin/AdminPagination"
import {
  Package,
  Search,
  Check,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  Save,
  Download,
  Upload,
  RefreshCw,
  Plus,
  Minus,
  Wand2,
  X,
  TrendingUp,
  FileSpreadsheet,
  Baby,
  Tag,
  Loader2,
  CheckCircle2,
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface InventoryVariant {
  id: string
  size: string
  color: string
  sku: string
  stock: number
  price: number | null
  regularPrice: number | null
  regularEdited?: boolean
  costPrice: number
  product: {
    id: string
    name: string
    slug: string
    price: number
    comparePrice?: number | null
    category?: { id: string; name: string } | null
  }
}

interface CategoryOption {
  id: string
  name: string
  slug: string
}

type Row = InventoryVariant & { effectivePrice: number; isPriceOverridden: boolean }

// Unsaved edits, by variant id. Kept outside the component so they survive a remount
// while the admin searches, filters, changes page or opens a product and comes back.
const unsaved = new Map<string, Row>()

const toRow = (v: InventoryVariant): Row => ({
  ...v,
  effectivePrice: v.price !== null ? v.price : v.product.price,
  isPriceOverridden: v.price !== null,
})

const AGE_STAGE_PRESETS = [
  { label: "All Ages", value: "" },
  { label: "0-3M", value: "0-3M" },
  { label: "3-6M", value: "3-6M" },
  { label: "6-12M", value: "6-12M" },
  { label: "12-18M", value: "12-18M" },
  { label: "18-24M", value: "18-24M" },
  { label: "2-3Y", value: "2-3Y" },
  { label: "3-4Y", value: "3-4Y" },
]

export default function InventoryBulkClient({
  variants,
  categories,
  total,
  page,
  totalPages,
  metrics,
}: {
  variants: InventoryVariant[]
  categories: CategoryOption[]
  total: number
  page: number
  totalPages: number
  metrics: {
    totalVariants: number
    lowStockCount: number
    outOfStockCount: number
    totalValuation: number
  }
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const [drafts, setDrafts] = useState<Record<string, Row>>(() => Object.fromEntries(unsaved))
  const rows = variants.map((v) => (drafts[v.id] ? { ...drafts[v.id], dirty: true } : { ...toRow(v), dirty: false }))

  useEffect(() => {
    unsaved.clear()
    for (const [id, row] of Object.entries(drafts)) unsaved.set(id, row)
    if (!unsaved.size) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [drafts])

  // apply a change to one row on screen, remembering it until it is saved
  const edit = (id: string, change: (r: Row) => Partial<Row>) => {
    const shown = variants.find((v) => v.id === id)
    setDrafts((prev) => {
      const base = prev[id] ?? (shown && toRow(shown))
      return base ? { ...prev, [id]: { ...base, ...change(base) } } : prev
    })
  }

  const [saving, setSaving] = useState(false)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Current query params
  const currentSearch = searchParams.get("search") || ""
  const currentCategory = searchParams.get("category") || ""
  const currentSize = searchParams.get("size") || ""
  const currentStock = searchParams.get("stock") || ""

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    params.delete("page")
    startTransition(() => {
      router.push(`/admin/inventory?${params.toString()}`)
    })
  }

  // Update cell field
  const updateRow = (
    id: string,
    field: "stock" | "price" | "regularPrice" | "costPrice" | "sku",
    value: any
  ) => {
    edit(id, () => (field === "price" ? { price: value, effectivePrice: value, isPriceOverridden: true } : field === "regularPrice" ? { regularPrice: value, regularEdited: true } : { [field]: value }))
  }

  // Quick increment/decrement modifiers
  const modifyStock = (id: string, delta: number) => edit(id, (r) => ({ stock: Math.max(0, r.stock + delta) }))

  // Auto-generate SKU based on product & variant attributes
  const generateSku = (id: string) => {
    edit(id, (r) => {
        const cleanName = r.product.name
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, 4)
        const cleanSize = (r.size || "STD").toUpperCase().replace(/[^A-Z0-9]/g, "")
        const cleanColor = (r.color || "DEF").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3)
        const newSku = `MB-${cleanName}-${cleanSize}-${cleanColor}`
        return { sku: newSku }
    })
    toast.success("SKU code generated")
  }

  // Save batch updates
  const saveBatch = async () => {
    const dirtyRows = Object.values(drafts)
    if (dirtyRows.length === 0) return

    setSaving(true)
    try {
      const updates = dirtyRows.map((r) => ({
        variantId: r.id,
        stock: r.stock,
        costPrice: r.costPrice,
        price: r.isPriceOverridden ? r.effectivePrice : null,
        ...(r.regularEdited ? { comparePrice: r.regularPrice } : {}),
        sku: r.sku,
      }))

      const res = await apiAction("/api/admin/inventory/bulk", { method: "PATCH", body: { updates }, error: "Failed to update inventory" })
      if (!res.ok) return
      if (res.data.failed) {
        toast.error(`${res.data.failed} item(s) could not be saved (a code may already be in use). Your edits are still here.`)
      } else {
        toast.success(`${res.data.succeeded} item(s) updated`)
        // keep anything typed while the save was running
        setDrafts((prev) => Object.fromEntries(Object.entries(prev).filter(([id, row]) => !dirtyRows.includes(row))))
      }
      router.refresh()
    } finally {
      setSaving(false)
    }
  }

  // Handle CSV Import
  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!importFile) {
      toast.error("Please select a CSV file to upload")
      return
    }

    setImporting(true)
    try {
      const formData = new FormData()
      formData.append("file", importFile)

      const res = await apiAction("/api/admin/inventory/import", { body: formData, error: "Import failed" })
      if (!res.ok) return
      toast.success(res.data.message || "Inventory imported")
      setImportModalOpen(false)
      setImportFile(null)
      router.refresh()
    } finally {
      setImporting(false)
    }
  }

  const dirtyCount = Object.keys(drafts).length

  const discard = async () => {
    if (await confirmDialog({ title: "Discard unsaved changes?", description: `${dirtyCount} item(s) will go back to the saved values.`, confirmLabel: "Discard", tone: "danger" })) setDrafts({})
  }

  return (
    <div className="space-y-6">
      {/* Top Page Header */}
      <AdminPageHeader
        title="Stock levels"
        description="Count stock and set cost and selling prices. Save when you are done."
        badge={
          <span className="rounded-full bg-border px-2.5 py-0.5 text-xs font-bold text-foreground">
            {metrics.totalVariants} items
          </span>
        }
        actions={
          <>
            <a
              href="/api/admin/inventory/export"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted transition-all shadow-2xs"
            >
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Export CSV</span>
            </a>

            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted transition-all shadow-2xs"
            >
              <Upload className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Import CSV</span>
            </button>

            <Button onClick={saveBatch} loading={saving} disabled={dirtyCount === 0}>
              {!saving && <Save className="h-4 w-4" />}
              {saving ? "Saving…" : `Save changes${dirtyCount ? ` (${dirtyCount})` : ""}`}
            </Button>
          </>
        }
      />

      {/* KPI Metric Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Items in catalogue"
          value={metrics.totalVariants.toLocaleString()}
          sub="Every size and colour"
          icon={Package}
          color="info"
        />

        <StatCard
          title="Out of stock"
          value={metrics.outOfStockCount}
          sub={
            metrics.outOfStockCount > 0
              ? "Unavailable for customer checkout"
              : "Zero inventory stockouts"
          }
          icon={AlertCircle}
          color="danger"
          href="/admin/inventory?stock=OUT"
        />

        <StatCard
          title="Low stock"
          value={metrics.lowStockCount}
          sub={
            metrics.lowStockCount > 0
              ? "Running low (≤ 5 units remaining)"
              : "All variants safely stocked"
          }
          icon={AlertTriangle}
          color="warning"
          href="/admin/inventory?stock=LOW"
        />

        <StatCard
          title="Stock value"
          value={`৳${metrics.totalValuation.toLocaleString()}`}
          sub="Estimate: 60% of price where no cost is set"
          icon={TrendingUp}
          color="success"
        />
      </div>

      {/* Main Table Card Container */}
      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        {/* Filters & Search Toolbar */}
        <div className="p-4 border-b border-border bg-card space-y-3.5">
          {/* Baby Age Stage filter chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <div className="flex items-center gap-1 text-xs font-bold text-muted-foreground uppercase tracking-wider mr-1 shrink-0">
              <Baby className="w-3.5 h-3.5 text-bunny-blue" />
              <span>Age:</span>
            </div>
            {AGE_STAGE_PRESETS.map((stg) => {
              const isActive = currentSize === stg.value
              return (
                <button
                  key={stg.value}
                  type="button"
                  onClick={() => updateParam("size", stg.value)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 shrink-0",
                    isActive
                      ? "bg-primary text-white shadow-xs"
                      : "bg-muted text-muted-foreground hover:bg-border hover:text-foreground"
                  )}
                >
                  {stg.label}
                </button>
              )
            })}
          </div>

          {/* Search, Category, and Stock Filters */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="search"
                aria-label="Search stock"
                defaultValue={currentSearch}
                placeholder="Search by product name, SKU, or color..."
                onChange={(e) => {
                  const v = e.target.value
                  clearTimeout((window as any)._inventorySearchTimer)
                  ;(window as any)._inventorySearchTimer = setTimeout(
                    () => updateParam("search", v),
                    350
                  )
                }}
                className="h-9 w-full rounded-xl border border-border bg-muted/70 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all"
              />
            </div>

            {/* Category Filter */}
            <select
              aria-label="Category"
              value={currentCategory}
              onChange={(e) => updateParam("category", e.target.value)}
              className="h-9 w-full sm:w-44 rounded-xl border border-border bg-muted/70 px-3 text-xs font-medium text-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            {/* Stock Health Filter */}
            <select
              aria-label="Stock level"
              value={currentStock}
              onChange={(e) => updateParam("stock", e.target.value)}
              className="h-9 w-full sm:w-44 rounded-xl border border-border bg-muted/70 px-3 text-xs font-medium text-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all"
            >
              <option value="">All Stock Levels</option>
              <option value="OUT">Stockout (0 units)</option>
              <option value="LOW">Low Stock (≤ 5 units)</option>
              <option value="IN_STOCK">Healthy (5+ units)</option>
            </select>

            {(currentSearch || currentCategory || currentSize || currentStock) && (
              <button
                type="button"
                onClick={() => router.push("/admin/inventory")}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Editable Inventory Table */}
        <div className="overflow-x-auto">
          <table className="admin-table-cards w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/75 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="py-3.5 pl-5 pr-3">Product & Category</th>
                <th className="py-3.5 px-3 w-48">SKU Code</th>
                <th className="py-3.5 px-3">Size / Age</th>
                <th className="py-3.5 px-3">Color</th>
                <th className="py-3.5 px-3 w-52">Stock & Modifiers</th>
                <th className="py-3.5 px-3 w-36">Purchase Cost</th>
                <th className="py-3.5 px-3 w-36">Sale Price</th>
                <th className="py-3.5 px-3 w-36">Regular Price</th>
                <th className="py-3.5 px-3 text-center">Margin</th>
                <th className="py-3.5 pr-5 pl-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card text-xs text-foreground">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-0">
                    <EmptyState
                      icon={Package}
                      title="No inventory variants found"
                      description="No items match your active search, category, or stock level criteria."
                      className="border-0 rounded-none py-14"
                    />
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const isOut = row.stock === 0
                  const isLow = row.stock > 0 && row.stock <= 5
                  const sellingPrice = row.effectivePrice
                  const costPrice = row.costPrice || 0
                  const profit = sellingPrice - costPrice
                  const marginPercent =
                    sellingPrice > 0 ? Math.round((profit / sellingPrice) * 100) : 0

                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        "transition-colors duration-150 hover:bg-muted/60",
                        row.dirty && "bg-warning-soft"
                      )}
                    >
                      {/* Product Name & Category */}
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="min-w-0 max-w-[200px]">
                          <Link
                            href={`/admin/products/${row.product.id}`}
                            className="font-semibold text-foreground hover:text-bunny-blue transition-colors truncate block"
                            title={row.product.name}
                          >
                            {row.product.name}
                          </Link>
                          <span className="inline-block text-xs text-muted-foreground mt-0.5">
                            {row.product.category?.name || "Uncategorized"}
                          </span>
                        </div>
                      </td>

                      {/* SKU with Auto-generate tool */}
                      <td data-label="SKU Code" className="py-3.5 px-3">
                        <div className="relative flex items-center">
                          <input
                            type="text"
                            aria-label={`SKU for ${row.product.name} ${row.size} ${row.color}`}
                            value={row.sku}
                            onChange={(e) =>
                              updateRow(row.id, "sku", e.target.value.toUpperCase())
                            }
                            placeholder="SKU-XXXX"
                            className="h-8 w-full rounded-lg border border-border bg-muted/70 px-2.5 pr-7 text-xs font-mono font-bold text-foreground focus:bg-card focus:outline-none focus:ring-1 focus:ring-ring transition-all uppercase"
                          />
                          <button
                            type="button"
                            onClick={() => generateSku(row.id)}
                            title="Auto-generate SKU"
                            aria-label="Auto-generate SKU"
                            className="absolute right-1.5 p-1 text-muted-foreground hover:text-bunny-blue transition-colors"
                          >
                            <Wand2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Size / Age */}
                      <td data-label="Size / Age" className="py-3.5 px-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-secondary text-primary border border-border">
                          {row.size || "Standard"}
                        </span>
                      </td>

                      {/* Color */}
                      <td data-label="Color" className="py-3.5 px-3">
                        <span className="text-muted-foreground">{row.color || "Default"}</span>
                      </td>

                      {/* Stock with quick modifier buttons */}
                      <td data-label="Stock & Modifiers" className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => modifyStock(row.id, -1)}
                              className="h-10 w-9 flex items-center justify-center rounded-l-lg border border-border bg-muted text-muted-foreground hover:bg-border text-xs font-bold"
                              title="-1 unit"
                              aria-label="Remove 1"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min={0}
                              aria-label={`Stock of ${row.product.name} ${row.size} ${row.color}`}
                              value={row.stock}
                              onChange={(e) =>
                                updateRow(
                                  row.id,
                                  "stock",
                                  parseInt(e.target.value) || 0
                                )
                              }
                              className={cn(
                                "h-10 w-14 border-y border-border px-1 text-center text-xs font-bold font-heading focus:bg-card focus:outline-none focus:ring-1 transition-all",
                                isOut
                                  ? "bg-danger-soft text-danger"
                                  : isLow
                                  ? "bg-warning-soft text-warning"
                                  : "bg-muted/50 text-foreground"
                              )}
                            />
                            <button
                              type="button"
                              onClick={() => modifyStock(row.id, 1)}
                              className="h-10 w-9 flex items-center justify-center rounded-r-lg border border-border bg-muted text-muted-foreground hover:bg-border text-xs font-bold"
                              title="+1 unit"
                              aria-label="Add 1"
                            >
                              +
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => modifyStock(row.id, 5)}
                              className="min-h-10 px-2 rounded-lg text-xs font-bold bg-muted text-muted-foreground hover:bg-secondary hover:text-primary border border-border"
                              title="+5 units"
                            >
                              +5
                            </button>
                            <button
                              type="button"
                              onClick={() => modifyStock(row.id, 10)}
                              className="min-h-10 px-2 rounded-lg text-xs font-bold bg-muted text-muted-foreground hover:bg-secondary hover:text-primary border border-border"
                              title="+10 units"
                            >
                              +10
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Purchase Cost Price */}
                      <td data-label="Purchase Cost" className="py-3.5 px-3">
                        <div className="relative flex items-center">
                          <span className="absolute left-2.5 text-xs font-semibold text-muted-foreground">
                            ৳
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            aria-label={`Cost of ${row.product.name} ${row.size} ${row.color}`}
                            value={row.costPrice}
                            onChange={(e) =>
                              updateRow(
                                row.id,
                                "costPrice",
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="h-8 w-full rounded-lg border border-border bg-muted/70 pl-6 pr-2 text-xs font-bold font-heading text-foreground focus:bg-card focus:outline-none focus:ring-1 focus:ring-ring transition-all"
                          />
                        </div>
                      </td>

                      {/* Selling Price (Inherited from product or custom) */}
                      <td data-label="Selling Price" className="py-3.5 px-3">
                        <div className="relative flex items-center">
                          <span className="absolute left-2.5 text-xs font-semibold text-muted-foreground">
                            ৳
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            aria-label={`Selling price of ${row.product.name} ${row.size} ${row.color}`}
                            value={row.effectivePrice}
                            onChange={(e) =>
                              updateRow(
                                row.id,
                                "price",
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className={cn(
                              "h-8 w-full rounded-lg border pl-6 pr-2 text-xs font-bold font-heading text-foreground focus:bg-card focus:outline-none focus:ring-1 focus:ring-ring transition-all",
                              row.isPriceOverridden
                                ? "border-border bg-secondary"
                                : "border-border bg-muted/70"
                            )}
                          />
                        </div>
                      </td>

                      <td data-label="Regular Price" className="py-3.5 px-3">
                        <div className="relative flex items-center">
                          <span className="absolute left-2.5 text-xs font-semibold text-muted-foreground">৳</span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            placeholder="None"
                            aria-label={`Regular price of ${row.product.name} ${row.size} ${row.color}`}
                            value={row.regularPrice ?? ""}
                            onChange={(e) => updateRow(row.id, "regularPrice", parseFloat(e.target.value) || null)}
                            className="h-8 w-full rounded-lg border border-border bg-muted/70 pl-6 pr-2 text-xs font-bold font-heading text-foreground focus:bg-card focus:outline-none focus:ring-1 focus:ring-ring transition-all"
                          />
                        </div>
                      </td>

                      {/* Profit Margin Indicator */}
                      <td data-label="Margin" className="py-3.5 px-3 text-center">
                        <span
                          className={cn(
                            "inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-xs font-extrabold border",
                            marginPercent >= 40
                              ? "bg-success-soft text-success border-success-line"
                              : marginPercent > 0
                              ? "bg-secondary text-primary border-border"
                              : "bg-danger-soft text-danger border-danger-line"
                          )}
                          title={`Profit: ৳${profit.toFixed(0)} per unit`}
                        >
                          {marginPercent}%
                        </span>
                      </td>

                      {/* Status */}
                      <td data-label="Status" className="py-3.5 pr-5 pl-3 text-right">
                        <StatusBadge
                          status={
                            isOut
                              ? "OUT_OF_STOCK"
                              : isLow
                              ? "LOW_STOCK"
                              : "IN_STOCK"
                          }
                          size="sm"
                        />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Server-side Pagination footer */}
        <div className="p-4 border-t border-border bg-muted/50">
          <AdminPagination
            page={page}
            totalPages={totalPages}
            basePath="/admin/inventory"
          />
        </div>
      </div>

      {/* stays in reach however far down the list you are, and lists edits from other pages */}
      {dirtyCount > 0 && (
        <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning-line bg-warning-soft p-3 shadow-bunny-soft md:bottom-4">
          <p className="text-sm font-semibold text-warning">{dirtyCount} item(s) changed but not saved</p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={discard} disabled={saving}>Discard</Button>
            <Button onClick={saveBatch} loading={saving}>Save changes</Button>
          </div>
        </div>
      )}

      {/* CSV Import Modal Dialog */}
      {importModalOpen && (
        <div role="dialog" aria-modal="true" aria-label="Import stock from CSV" onKeyDown={(e) => e.key === "Escape" && setImportModalOpen(false)} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-card shadow-2xl border border-border animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-muted/75">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-bunny-blue" />
                <h3 className="font-heading text-base font-bold text-foreground">
                  Bulk CSV Inventory Import
                </h3>
              </div>
              <button
                autoFocus
                aria-label="Close"
                onClick={() => setImportModalOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-border hover:text-muted-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleImportSubmit} className="p-6 space-y-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                Upload a CSV spreadsheet with updated stock quantities, wholesale purchase costs, and retail prices. Column headers can include{" "}
                <code className="bg-muted px-1 py-0.5 rounded text-foreground font-mono">
                  SKU
                </code>
                ,{" "}
                <code className="bg-muted px-1 py-0.5 rounded text-foreground font-mono">
                  Stock
                </code>
                ,{" "}
                <code className="bg-muted px-1 py-0.5 rounded text-foreground font-mono">
                  Purchase Cost
                </code>
                , and{" "}
                <code className="bg-muted px-1 py-0.5 rounded text-foreground font-mono">
                  Selling Price
                </code>
                .
              </p>

              <div
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); setImportFile(e.dataTransfer.files?.[0] || null) }}
                className="border-2 border-dashed border-border hover:border-ring rounded-2xl p-6 text-center cursor-pointer bg-muted/50 hover:bg-secondary transition-all"
              >
                <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-xs font-bold text-foreground">
                  {importFile ? importFile.name : "Click to select or drop CSV file"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Supported format: .csv (Max 10MB)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={importing || !importFile}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-primary text-xs font-semibold text-white hover:bg-primary disabled:opacity-50 transition-colors shadow-2xs"
                >
                  {importing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{importing ? "Processing CSV…" : "Upload & Sync"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
