"use client"

import { statusLabel } from "@/components/admin/ui/StatusBadge"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { useRouter, useSearchParams } from "next/navigation"
import { format } from "date-fns"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { EmptyState } from "@/components/admin/ui/EmptyState"
import {
  Search,
  Users,
  ShoppingBag,
  Lock,
  Unlock,
  Eye,
  ExternalLink,
  Mail,
  Phone,
  Calendar,
  X,
  ShieldCheck,
  UserCheck,
} from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"

type Order = {
  id: string
  orderNumber: string
  status: string
  total: number
  createdAt: string
}

type Customer = {
  id: string
  name: string
  email: string
  phone: string
  role: string
  isLocked: boolean
  joinedDate: string
  totalOrders: number
  totalSpent: number
  orders: Order[]
  lastOrderAt?: string
}

export function CustomerClient({ data }: { data: Customer[] }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "")
  const [selectedRole, setSelectedRole] = useState<string>("")
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [lockLoading, setLockLoading] = useState(false)

  const toggleLock = async (customer: Customer) => {
    if (!customer.id.startsWith("guest:")) {
      if (!customer.isLocked && !(await confirmDialog({ title: `Lock ${customer.name}'s account?`, description: "They will not be able to use their account until you unlock it.", confirmLabel: "Lock account", tone: "danger" }))) return
      setLockLoading(true)
      try {
        const res = await apiAction(`/api/admin/customers/${customer.id}/lock`, {
          method: "PATCH",
          body: { locked: !customer.isLocked },
          success: customer.isLocked ? "Account unlocked" : "Account locked",
          error: "Could not update the account",
        })
        if (res.ok) {
          setSelectedCustomer({ ...customer, isLocked: !customer.isLocked })
          router.refresh()
        }
      } finally {
        setLockLoading(false)
      }
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchTerm.trim()) {
      router.push(`/admin/customers?search=${encodeURIComponent(searchTerm.trim())}`)
    } else {
      router.push(`/admin/customers`)
    }
  }

  const filteredData = data.filter((c) => {
    if (!selectedRole) return true
    if (selectedRole === "REGISTERED") return c.role === "CUSTOMER"
    if (selectedRole === "GUEST") return c.role === "GUEST"
    if (selectedRole === "VIP") return c.totalOrders >= 3 || c.totalSpent >= 5000
    return true
  })

  const pg = usePagination(filteredData, 20)
  return (
    <div>
      {/* Search & Filter Header Bar */}
      <div className="p-4 border-b border-border bg-card space-y-3.5">
        {/* Quick Role / Segment Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {[
            { value: "", label: "All Parents & Guests" },
            { value: "REGISTERED", label: "Registered Accounts" },
            { value: "VIP", label: "VIP Club / Repeat Parents" },
            { value: "GUEST", label: "Guest Shoppers" },
          ].map((tab) => {
            const isActive = selectedRole === tab.value
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setSelectedRole(tab.value)}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150",
                  isActive
                    ? "bg-primary text-white shadow-xs"
                    : "bg-muted text-muted-foreground hover:bg-border hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Live Search Input */}
        <form onSubmit={handleSearch} className="flex items-center gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="search"
              placeholder="Search parent name, email address, or phone..." aria-label="Search parent name, email address, or phone"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-9 w-full rounded-xl border border-border bg-muted/70 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-4 rounded-xl bg-primary text-xs font-semibold text-white hover:bg-primary transition-colors shadow-2xs shrink-0"
          >
            Search
          </button>
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("")
                router.push("/admin/customers")
              }}
              className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted transition-colors"
            >
              <X className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Clear</span>
            </button>
          )}
        </form>
      </div>

      {/* Modern Customers Table */}
      <div className="overflow-x-auto">
        <table className="admin-table-cards w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/75 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <th className="py-3.5 pl-5 pr-3">Parent / Customer</th>
              <th className="py-3.5 px-3">Contact</th>
              <th className="py-3.5 px-3">Type</th>
              <th className="py-3.5 px-3">First Seen</th>
              <th className="py-3.5 px-3">Orders</th>
              <th className="py-3.5 px-3">Total Spent</th>
              <th className="py-3.5 pr-5 pl-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card text-xs text-foreground">
            {filteredData.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-0">
                  <EmptyState
                    icon={Users}
                    title="No customers found"
                    description="No parent or shopper profiles matched the search criteria."
                    className="border-0 rounded-none py-14"
                  />
                </td>
              </tr>
            ) : (
              pg.pageItems.map((customer) => {
                const isGuest = customer.id.startsWith("guest:")
                const isVip = customer.totalOrders >= 3 || customer.totalSpent >= 5000

                return (
                  <tr
                    key={customer.id}
                    onClick={() => setSelectedCustomer(customer)}
                    className="cursor-pointer transition-colors duration-150 hover:bg-muted/80 group"
                  >
                    {/* Name & Avatar */}
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold uppercase shadow-2xs",
                            isGuest
                              ? "bg-muted text-muted-foreground"
                              : isVip
                              ? "bg-warning text-white"
                              : "bg-secondary text-primary"
                          )}
                        >
                          {customer.name?.[0] || "P"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-foreground group-hover:text-bunny-blue transition-colors truncate max-w-[160px]">
                              {customer.name}
                            </span>
                            {isVip && (
                              <span className="rounded bg-warning-soft px-1.5 py-0.2 text-xs font-extrabold text-warning">
                                VIP
                              </span>
                            )}
                            {customer.isLocked && (
                              <span className="rounded bg-danger-soft px-1.5 py-0.2 text-xs font-bold text-danger">
                                Locked
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {customer.email || "No email on record"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Phone */}
                    <td data-label="Contact" className="py-3.5 px-3">
                      <span className="font-mono text-xs text-foreground">
                        {customer.phone || "—"}
                      </span>
                    </td>

                    {/* Role Pill */}
                    <td data-label="Type" className="py-3.5 px-3">
                      <span
                        className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border",
                          customer.role === "ADMIN"
                            ? "bg-danger-soft text-danger border-danger-line"
                            : customer.role === "STAFF"
                            ? "bg-secondary text-primary border-border"
                            : isGuest
                            ? "bg-muted text-muted-foreground border-border"
                            : "bg-secondary text-primary border-border"
                        )}
                      >
                        {statusLabel(customer.role)}
                      </span>
                    </td>

                    {/* Joined Date */}
                    <td data-label="First Seen" className="py-3.5 px-3 text-muted-foreground whitespace-nowrap">
                      {format(new Date(customer.joinedDate), "MMM d, yyyy")}
                    </td>

                    {/* Orders Count */}
                    <td data-label="Orders" className="py-3.5 px-3">
                      <span className="inline-flex items-center rounded-lg bg-muted px-2.5 py-0.5 text-xs font-bold text-foreground">
                        {customer.totalOrders}
                      </span>
                    </td>

                    {/* Total Spent */}
                    <td data-label="Total Spent" className="py-3.5 px-3 font-heading font-bold text-foreground whitespace-nowrap">
                      ৳{customer.totalSpent.toLocaleString()}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 pr-5 pl-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedCustomer(customer)
                        }}
                        aria-label={`View ${customer.name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:border-border hover:text-bunny-blue hover:bg-secondary transition-all shadow-2xs"
                        title="View orders history"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
          <Pager {...pg} onPage={pg.setPage} />

      {/* Customer Order History Modal Drawer */}
      {selectedCustomer && (
        <div role="dialog" aria-modal="true" aria-label="Customer details" onKeyDown={(e) => e.key === "Escape" && setSelectedCustomer(null)} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-card shadow-2xl border border-border animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-muted/75">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary font-extrabold text-white">
                  {selectedCustomer.name?.[0] || "P"}
                </div>
                <div>
                  <h3 className="font-heading text-base font-bold text-foreground">
                    {selectedCustomer.name}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedCustomer.email || "No email"} · {selectedCustomer.phone || "No phone"}
                  </p>
                  {selectedCustomer.phone && (
                    <Link className="text-xs font-semibold underline" href={`/admin/customers/${selectedCustomer.phone}`}>Open full profile</Link>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!selectedCustomer.id.startsWith("guest:") && (
                  <button
                    onClick={() => toggleLock(selectedCustomer)}
                    disabled={lockLoading}
                    className={cn(
                      "inline-flex items-center gap-1.5 h-8 px-3 rounded-xl text-xs font-semibold border transition-all",
                      selectedCustomer.isLocked
                        ? "bg-danger-soft text-danger border-danger-line hover:bg-danger-soft"
                        : "bg-card text-foreground border-border hover:bg-muted"
                    )}
                  >
                    {selectedCustomer.isLocked ? (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Unlock Account</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Lock Account</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="rounded-xl p-1.5 text-muted-foreground hover:bg-border hover:text-muted-foreground transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body: Order List */}
            <div className="max-h-[55vh] overflow-y-auto p-5">
              <div className="flex items-center justify-between mb-3 px-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Past Orders ({selectedCustomer.orders.length})
                </h4>
                <span className="text-xs font-bold text-foreground">
                  Total Spent: ৳{selectedCustomer.totalSpent.toLocaleString()}
                </span>
              </div>

              {selectedCustomer.orders.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No orders recorded for this customer.
                </div>
              ) : (
                <div className="divide-y divide-border border border-border rounded-xl overflow-hidden">
                  {selectedCustomer.orders.map((order) => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between p-3.5 hover:bg-muted transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="font-mono text-xs font-bold text-foreground hover:text-bunny-blue"
                          >
                            {order.orderNumber}
                          </Link>
                          <StatusBadge status={order.status} size="sm" />
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {format(new Date(order.createdAt), "MMM d, yyyy · h:mm a")}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-heading text-xs font-bold text-foreground">
                          ৳{Number(order.total).toLocaleString()}
                        </span>
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-bunny-blue hover:border-border transition-all"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-border bg-muted px-5 py-3 text-right">
              <button
                autoFocus
                onClick={() => setSelectedCustomer(null)}
                className="h-10 px-4 rounded-xl bg-primary text-xs font-semibold text-white hover:bg-primary transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
