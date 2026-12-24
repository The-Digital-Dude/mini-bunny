"use client"

import { bdDate } from "@/lib/bdTime"
import { useState } from "react"
import Link from "next/link"
import {
  Download, FileText, Users, ShoppingBag, DollarSign,
  PackageCheck, Calendar, ArrowRight, ShieldCheck, CheckCircle2,
  FileSpreadsheet, Receipt, Sparkles
} from "lucide-react"
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader"
import { AdminCard } from "@/components/admin/ui/AdminCard"
import { toast } from "sonner"

const EXPORT_PRESETS = [
  {
    id: "orders",
    title: "Full Orders Ledger",
    subtitle: "Complete transaction and courier fulfillment records",
    icon: FileText,
    accent: "bg-warning/10 text-warning border-warning/20",
    badge: "Most Popular",
    fields: [
      "Order Number & Date", "Customer Contact & Phone", "Full Shipping Address",
      "Payment Method & Status", "Subtotal, Discount & Shipping", "Estimated COGS & Gross Margin",
      "Item Breakdown & Sizes"
    ],
  },
  {
    id: "inventory",
    title: "Stock Valuation & Margins",
    subtitle: "Active variant inventory, cost prices & total valuation in ৳",
    icon: PackageCheck,
    accent: "bg-success/10 text-success border-success/20",
    badge: "Financial Audit",
    fields: [
      "SKU & Product Name", "Size & Color Attributes", "Current Stock Units",
      "Unit Purchase Cost (COGS)", "Selling Retail Price", "Total Stock Valuation (৳)",
      "Gross Profit Margin %"
    ],
  },
  {
    id: "customers",
    title: "Customer Lifetime Value (LTV)",
    subtitle: "Customer acquisition, order frequency, and VIP buyer segmentation",
    icon: Users,
    accent: "bg-primary/10 text-primary border-primary/20",
    badge: "Marketing",
    fields: [
      "Customer ID & Full Name", "Email & Verified Phone", "Registration Date",
      "Total Orders Count", "Lifetime Spend (৳)", "VIP Loyalty Tier",
      "Most Recent Order Date"
    ],
  },
  {
    id: "products",
    title: "Product Catalog Master",
    subtitle: "Complete product catalog with variants, pricing & units sold",
    icon: ShoppingBag,
    accent: "bg-primary/10 text-primary border-primary/20",
    badge: "Catalog",
    fields: [
      "Product Title & Slug", "Category & Brand", "Base & Compare Pricing",
      "Total Inventory Count", "Variant Count & SKUs", "Published Status",
      "Lifetime Units Sold"
    ],
  },
  {
    id: "pnl",
    title: "P&L Financial Ledger",
    subtitle: "Daily & monthly accounting sheet with revenue, COGS, expenses & net profit",
    icon: DollarSign,
    accent: "bg-danger/10 text-danger border-danger/20",
    badge: "Accounting",
    fields: [
      "Date / Billing Cycle", "Gross Catalog Sales", "Discounts & Promo Deductions",
      "Shipping Collected", "Inventory Product COGS", "Operating Expenses",
      "Net Realized Profit & Margin %"
    ],
  },
]

export default function ExportClient() {
  const [selectedPreset, setSelectedPreset] = useState("orders")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [loading, setLoading] = useState(false)

  // Quick date ranges
  function applyQuickDate(days: number) {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - (days - 1))
    setFrom(bdDate(start))
    setTo(bdDate(end))
  }

  function clearDates() {
    setFrom("")
    setTo("")
  }

  async function handleExport() {
    setLoading(true)
    const params = new URLSearchParams({ type: selectedPreset })
    if (from) params.set("from", from)
    if (to) params.set("to", to)

    try {
      const res = await fetch(`/api/admin/export?${params}`)
      if (!res.ok) {
        toast.error("Export failed. Please check your date range.")
        setLoading(false)
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      const dateSuffix = bdDate()
      a.download = `mini-bunny-${selectedPreset}-${dateSuffix}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(linkCleaner(url))
      toast.success(`${EXPORT_PRESETS.find(p => p.id === selectedPreset)?.title} exported successfully!`)
    } catch {
      toast.error("Error generating export file")
    } finally {
      setLoading(false)
    }
  }

  function linkCleaner(url: string) {
    const dummy = document.createElement("span")
    URL.revokeObjectURL(url)
    return dummy
  }

  const currentPreset = EXPORT_PRESETS.find(p => p.id === selectedPreset) || EXPORT_PRESETS[0]

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Export data"
        description="Download orders, stock and customers as CSV spreadsheets."
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/admin/analytics"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-card border border-border text-foreground hover:bg-muted transition shadow-xs"
            >
              Analytics Dashboard
            </Link>
            <Link
              href="/admin/reports"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-card border border-border text-foreground hover:bg-muted transition shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-muted-foreground" />
              Financial Reports
            </Link>
          </div>
        }
      />

      {/* ── Preset Selection Grid ─────────────────────────────────────────── */}
      <div>
        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider mb-3">
          Choose what to export
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EXPORT_PRESETS.map((p) => {
            const isSelected = selectedPreset === p.id
            const Icon = p.icon
            return (
              <button
                key={p.id}
                aria-pressed={isSelected}
                onClick={() => setSelectedPreset(p.id)}
                className={`relative p-5 rounded-2xl border text-left transition-all duration-200 ${
                  isSelected
                    ? "bg-card border-primary ring-2 ring-primary/20"
                    : "bg-card border-border/80 hover:border-border hover:shadow-xs"
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className={`p-2.5 rounded-xl border ${p.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`px-2 py-0.5 text-xs font-bold uppercase rounded-full ${
                    isSelected ? "bg-secondary text-primary" : "bg-muted text-muted-foreground"
                  }`}>
                    {p.badge}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-foreground">{p.title}</h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{p.subtitle}</p>

                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs font-semibold">
                  <span className={isSelected ? "text-primary" : "text-muted-foreground"}>
                    {isSelected ? "Selected" : "Click to select"}
                  </span>
                  <ArrowRight className={`w-3.5 h-3.5 transition-transform ${isSelected ? "text-primary translate-x-0.5" : "text-muted-foreground"}`} />
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Export Configuration & Download Box ──────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Date Filter & Trigger */}
        <div className="lg:col-span-2">
          <AdminCard
            title={`Configure: ${currentPreset.title}`}
            description="Select an optional date range to filter your export file"
          >
            <div className="space-y-5 pt-2">
              {/* Quick Range Buttons */}
              <div>
                <p className="text-xs font-semibold text-foreground block mb-2">
                  Quick dates
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => applyQuickDate(7)}
                    className="min-h-10 px-3 py-1.5 text-xs font-semibold rounded-xl bg-muted text-foreground hover:bg-border transition"
                  >
                    Last 7 Days
                  </button>
                  <button
                    onClick={() => applyQuickDate(30)}
                    className="min-h-10 px-3 py-1.5 text-xs font-semibold rounded-xl bg-muted text-foreground hover:bg-border transition"
                  >
                    Last 30 Days
                  </button>
                  <button
                    onClick={() => applyQuickDate(90)}
                    className="min-h-10 px-3 py-1.5 text-xs font-semibold rounded-xl bg-muted text-foreground hover:bg-border transition"
                  >
                    Last 90 Days
                  </button>
                  <button
                    onClick={clearDates}
                    className="min-h-10 px-3 py-1.5 text-xs font-semibold rounded-xl border border-border text-muted-foreground hover:bg-muted transition"
                  >
                    All time
                  </button>
                </div>
              </div>

              {/* Custom Date Pickers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ex-from" className="text-xs font-semibold text-foreground mb-1.5 block">Start Date (From)</label>
                  <input id="ex-from"
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-muted border border-border text-foreground"
                  />
                </div>
                <div>
                  <label htmlFor="ex-to" className="text-xs font-semibold text-foreground mb-1.5 block">End Date (To)</label>
                  <input id="ex-to"
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-muted border border-border text-foreground"
                  />
                </div>
              </div>

              {/* Download Trigger */}
              <div className="pt-3 border-t border-border">
                <button
                  onClick={handleExport}
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  {loading ? "Generating CSV file..." : `Download ${currentPreset.title} (.CSV)`}
                </button>
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Standard UTF-8 CSV formatted file compatible with Microsoft Excel, Google Sheets, and accounting software.
                </p>
              </div>
            </div>
          </AdminCard>
        </div>

        {/* Dataset Schema & Included Columns */}
        <div className="lg:col-span-1">
          <AdminCard
            title="What is in the file"
            description="Columns in this export"
          >
            <div className="space-y-2.5 pt-2">
              {currentPreset.fields.map((field, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-muted border border-border">
                  <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                  <span className="font-medium text-foreground">{field}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 p-3 rounded-xl bg-warning-soft border border-warning-line/80 flex items-start gap-2 text-xs text-warning">
              <ShieldCheck className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <p className="text-xs">
                Exported files contain live database records. Please handle customer contact info securely in compliance with data privacy.
              </p>
            </div>
          </AdminCard>
        </div>
      </div>
    </div>
  )
}
