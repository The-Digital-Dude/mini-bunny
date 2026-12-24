"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useCallback } from "react"
import { Search, Baby, X } from "lucide-react"
import { cn } from "@/lib/utils"

const BABY_AGE_STAGES = [
  { code: "", label: "All Ages" },
  { code: "0-3M", label: "0–3M" },
  { code: "3-6M", label: "3–6M" },
  { code: "6-12M", label: "6–12M" },
  { code: "12-18M", label: "12–18M" },
  { code: "18-24M", label: "18–24M" },
  { code: "2-3Y", label: "2–3Y" },
  { code: "3-4Y", label: "3–4Y" },
]

export default function ProductsFilters({
  currentSearch,
}: {
  currentSearch: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentSize = searchParams.get("size") || ""
  const currentStatus = searchParams.get("status") || ""

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) params.set(key, value)
      else params.delete(key)
      params.delete("page")
      router.push(`/admin/products?${params.toString()}`)
    },
    [router, searchParams]
  )

  const clearAll = () => {
    router.push("/admin/products")
  }

  const hasActiveFilters = Boolean(currentSearch || currentSize || currentStatus)

  return (
    <div className="border-b border-border bg-card p-4 space-y-3.5">
      {/* Age Stage Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <div className="flex items-center gap-1 text-xs font-bold text-muted-foreground uppercase tracking-wider mr-1 shrink-0">
          <Baby className="w-3.5 h-3.5 text-bunny-blue" />
          <span>Stage:</span>
        </div>
        {BABY_AGE_STAGES.map((stg) => {
          const isActive = currentSize === stg.code
          return (
            <button
              key={stg.code}
              type="button"
              onClick={() => update("size", stg.code)}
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

      {/* Search Bar and Status Selector */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            defaultValue={currentSearch}
            placeholder="Search products by title, SKU, or tags..." aria-label="Search products by title, SKU, or tags"
            onChange={(e) => {
              const v = e.target.value
              clearTimeout((window as any)._productSearchTimer)
              ;(window as any)._productSearchTimer = setTimeout(
                () => update("search", v),
                350
              )
            }}
            className="h-9 w-full rounded-xl border border-border bg-muted/70 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto ml-auto">
          <select aria-label="Filter by status"
            value={currentStatus}
            onChange={(e) => update("status", e.target.value)}
            className="h-9 rounded-xl border border-border bg-muted/70 px-3 text-xs font-medium text-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all"
          >
            <option value="">All Visibility</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive / Draft</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={clearAll}
              className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <X className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
