"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useCallback } from "react"
import { Search, X, Filter } from "lucide-react"
import { cn } from "@/lib/utils"
import { CHANNELS, CHANNEL_LABEL } from "@/lib/channels"

const STATUS_TABS = [
  { value: "", label: "All Orders" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PROCESSING", label: "Processing" },
  { value: "PACKED", label: "Packed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "PARTIALLY_DELIVERED", label: "Partly delivered" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "RETURNED", label: "Returned" },
]

export default function OrdersFilters({
  currentSearch,
  currentStatus,
  currentPayment,
  currentChannel = "",
}: {
  currentSearch: string
  currentStatus: string
  currentPayment: string
  currentChannel?: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) params.set(key, value)
      else params.delete(key)
      params.delete("page")
      router.push(`/admin/orders?${params.toString()}`)
    },
    [router, searchParams]
  )

  const clearAll = () => {
    router.push("/admin/orders")
  }

  const hasActiveFilters = Boolean(currentSearch || currentStatus || currentPayment || currentChannel)

  return (
    <div className="border-b border-border bg-card p-4 space-y-3.5">
      {/* Quick Status Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {STATUS_TABS.map((tab) => {
          const isActive = currentStatus === tab.value
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => update("status", tab.value)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150",
                isActive
                  ? "bg-primary text-white shadow-xs"
                  : "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Search Input & Select Filter Row */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            aria-label="Search orders"
            defaultValue={currentSearch}
            placeholder="Search by order #, customer name, or phone..."
            onChange={(e) => {
              const v = e.target.value
              clearTimeout((window as any)._orderSearchTimer)
              ;(window as any)._orderSearchTimer = setTimeout(
                () => update("search", v),
                350
              )
            }}
            className="h-9 w-full rounded-xl border border-border bg-muted/70 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:bg-card   transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto ml-auto">
          <select
            value={currentChannel}
            aria-label="Sales channel"
            onChange={(e) => update("channel", e.target.value)}
            className="h-9 rounded-xl border border-border bg-muted/70 px-3 text-xs font-medium text-foreground focus:bg-card   transition-all"
          >
            <option value="">All Channels</option>
            {CHANNELS.map((c) => (
              <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>
            ))}
          </select>
          <select
            value={currentPayment}
            aria-label="Payment method"
            onChange={(e) => update("paymentMethod", e.target.value)}
            className="h-9 rounded-xl border border-border bg-muted/70 px-3 text-xs font-medium text-foreground focus:bg-card   transition-all"
          >
            <option value="">All Payment Methods</option>
            <option value="BKASH">bKash</option>
            <option value="NAGAD">Nagad</option>
            <option value="ROCKET">Rocket</option>
            <option value="COD">Cash On Delivery (COD)</option>
            <option value="STORE_CREDIT">Store Credit</option>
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
