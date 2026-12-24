"use client"

import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { Button } from "@/components/admin/ui/Button"
import { bdDate } from "@/lib/bdTime"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Receipt, Plus, Search, Filter, Trash2, Edit2,
  DollarSign, TrendingUp, Tag, Calendar, AlertCircle,
  Sparkles, Layers
} from "lucide-react"
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader"
import { StatCard } from "@/components/admin/ui/StatCard"
import { AdminCard } from "@/components/admin/ui/AdminCard"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

const CATEGORIES = [
  { id: "Marketing & Ads", label: "Marketing & Ads (Meta/Google)" },
  { id: "Packaging", label: "Packaging & Poly Bags" },
  { id: "Delivery", label: "Courier & Shipping Fees" },
  { id: "Supplier Restock", label: "Supplier / Restock" },
  { id: "Rent & Utilities", label: "Rent & Utilities" },
  { id: "Salaries", label: "Salaries & Wages" },
  { id: "Software & Tech", label: "Software & Hosting" },
  { id: "Other", label: "Other Operational Costs" },
]

type Expense = {
  id: string
  category: string
  amount: number
  date: string
  note: string | null
}

function fmt(n: number) {
  return `৳${Math.round(n || 0).toLocaleString()}`
}

export function ExpenseClient({ data }: { data: Expense[] }) {
  const router = useRouter()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [selectedCategory, setSelectedCategory] = useState("Marketing & Ads")
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState(bdDate())
  const [note, setNote] = useState("")
  const [submitting, setSubmitting] = useState(false)

  // Filters
  const [filterCategory, setFilterCategory] = useState("ALL")
  const [searchQuery, setSearchQuery] = useState("")

  const total = data.reduce((s, e) => s + e.amount, 0)
  
  // This month's expenses
  const currentMonth = new Date().getMonth()
  const currentYear = new Date().getFullYear()
  const thisMonthExpenses = data
    .filter(e => {
      const d = new Date(e.date)
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear
    })
    .reduce((s, e) => s + e.amount, 0)

  // Top category
  const categoryTotals: Record<string, number> = {}
  data.forEach(e => {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount
  })
  const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0]

  // Filtered expenses
  const filtered = data.filter(e => {
    const matchesCategory = filterCategory === "ALL" || e.category.toLowerCase().includes(filterCategory.toLowerCase())
    const matchesSearch = !searchQuery || 
      (e.note && e.note.toLowerCase().includes(searchQuery.toLowerCase())) ||
      e.category.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesSearch
  })

  const pg = usePagination(filtered, 20)
  function openCreate() {
    setEditing(null)
    setSelectedCategory("Marketing & Ads")
    setAmount("")
    setDate(bdDate())
    setNote("")
    setIsDialogOpen(true)
  }

  function openEdit(e: Expense) {
    setEditing(e)
    setSelectedCategory(e.category)
    setAmount(String(e.amount))
    setDate(e.date.slice(0, 10))
    setNote(e.note || "")
    setIsDialogOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      const url = editing ? `/api/admin/expenses/${editing.id}` : "/api/admin/expenses"
      const method = editing ? "PATCH" : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: selectedCategory, amount: parseFloat(amount), date, note }),
      })
      if (res.ok) {
        toast.success(editing ? "Expense entry updated" : "New expense logged successfully")
        setIsDialogOpen(false)
        router.refresh()
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to save expense")
      }
    } catch {
      toast.error("Error saving expense")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    if (!(await confirmDialog({ title: "Delete this expense?", description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/expenses/${id}`, { method: "DELETE", success: "Expense deleted", error: "Could not delete the expense" })
    if (res.ok) router.refresh()
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Expenses"
        description="Track operational overhead, advertising spend, packaging, courier expenses, and supplier payouts"
        actions={
          <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add expense</Button>
        }
      />

      {/* ── KPI Stat Cards ────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total spent"
          value={fmt(total)}
          sub="All time"
          icon={Receipt}
          color="neutral"
        />
        <StatCard
          title="This month"
          value={fmt(thisMonthExpenses)}
          sub="Spent so far"
          icon={TrendingUp}
          color="neutral"
        />
        <StatCard
          title="Biggest category"
          value={topCategory ? topCategory[0] : "None"}
          sub={topCategory ? `${fmt(topCategory[1])} total spend` : "No records"}
          icon={Tag}
          color="neutral"
        />
        <StatCard
          title="Average expense"
          value={data.length > 0 ? fmt(total / data.length) : "৳0"}
          sub={`${data.length} total entries`}
          icon={DollarSign}
          color="neutral"
        />
      </div>

      {/* ── Filter Bar & Search ───────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-card p-3 rounded-2xl border border-border/80 shadow-xs">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {["ALL", "Marketing", "Packaging", "Delivery", "Supplier", "Rent", "Salaries", "Software", "Other"].map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              aria-pressed={filterCategory === cat}
              className={`min-h-10 px-3 py-1 text-xs font-semibold rounded-lg transition ${
                filterCategory === cat
                  ? "bg-primary text-white shadow-xs"
                  : "bg-muted/80 text-muted-foreground hover:bg-border/80 hover:text-foreground"
              }`}
            >
              {cat === "ALL" ? "All Categories" : cat}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
              aria-label="Search expenses"
            placeholder="Search notes or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-muted border border-border transition"
          />
        </div>
      </div>

      {/* ── Expenses Table ────────────────────────────────────────────────── */}
      <AdminCard
        title="All expenses"
        description={`Displaying ${filtered.length} of ${data.length} recorded expenses`}
        actions={
          <span className="text-xs font-bold font-mono text-foreground">
            Filtered Total: {fmt(filtered.reduce((s, e) => s + e.amount, 0))}
          </span>
        }
      >
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            <Receipt className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="font-semibold text-muted-foreground">No expenses found</p>
            <p className="mt-0.5">Try clearing your search or category filter.</p>
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="admin-table-cards w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground uppercase font-semibold">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Description / Note</th>
                  <th className="py-2.5 px-3 text-right">Amount (৳)</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pg.pageItems.map((e) => {
                  return (
                    <tr key={e.id} className="hover:bg-muted/80 transition">
                      <td data-label="Date" className="py-3 px-3 font-mono text-muted-foreground">
                        {new Date(e.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                      </td>
                      <td data-label="Category" className="py-3 px-3">
                        <span className={`inline-flex items-center gap-1 font-semibold px-2.5 py-0.5 rounded-md text-xs border bg-muted text-foreground border-border`}>
                          {e.category}
                        </span>
                      </td>
                      <td data-label="Note" className="py-3 px-3 font-medium text-foreground">
                        {e.note || <span className="text-muted-foreground italic">No notes added</span>}
                      </td>
                      <td data-label="Amount" className="py-3 px-3 text-right font-mono font-bold text-foreground">
                        {fmt(e.amount)}
                      </td>
                      <td className="py-3 px-3 text-right space-x-1.5">
                        <button
                          onClick={() => openEdit(e)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition"
                              aria-label="Edit expense"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(e.id)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-danger hover:text-danger hover:bg-danger-soft transition"
                              aria-label="Delete expense"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Pager {...pg} onPage={pg.setPage} />
          </>
        )}
      </AdminCard>

      {/* ── Add / Edit Expense Dialog ─────────────────────────────────────── */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md bg-card p-6 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              {editing ? "Edit Expense Entry" : "Log New Operational Expense"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 mt-3">
            <div>
              <label htmlFor="exp-cat" className="text-xs font-semibold text-foreground mb-1.5 block">Expense Category</label>
              <select id="exp-cat"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-muted border border-border font-medium text-foreground"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exp-amt" className="text-xs font-semibold text-foreground mb-1.5 block">Amount (৳)</label>
              <input id="exp-amt"
                required
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 5000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-muted border border-border font-mono font-bold text-foreground"
              />
            </div>

            <div>
              <label htmlFor="exp-date" className="text-xs font-semibold text-foreground mb-1.5 block">Expense Date</label>
              <input id="exp-date"
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-muted border border-border text-foreground"
              />
            </div>

            <div>
              <label htmlFor="exp-note" className="text-xs font-semibold text-foreground mb-1.5 block">Description / Reference Note</label>
              <input id="exp-note"
                type="text"
                placeholder="e.g. Facebook campaign for Winter Onesies / Receipt #8492"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-muted border border-border text-foreground"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <Button variant="secondary" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" loading={submitting}>{editing ? "Save changes" : "Save expense"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
