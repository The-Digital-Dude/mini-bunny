"use client"

import { useState, useEffect, useRef } from "react"
import { toast } from "sonner"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import {
  Search,
  ShoppingCart,
  Bell,
  Menu,
  Plus,
  ChevronDown,
  LogOut,
  Settings,
  ExternalLink,
  ChevronRight,
  Package,
  RotateCcw,
  CreditCard,
  CheckCircle2,
} from "lucide-react"
import { useAdminStore } from "@/store/useAdminStore"
import { crumbsFor } from "@/components/admin/nav"
import { cn } from "@/lib/utils"

function beep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    gain.gain.value = 0.08
    osc.frequency.value = 880
    osc.connect(gain).connect(ctx.destination)
    osc.onended = () => ctx.close()
    osc.start()
    osc.stop(ctx.currentTime + 0.18)
  } catch {
    // browsers block sound until the page has been clicked
  }
}

export default function AdminTopbar({ email, onMenu }: { email: string; onMenu: () => void }) {
  const pathname = usePathname()
  const { setCommandPaletteOpen, badges, fetchBadges, notifications, sound } = useAdminStore()
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const notifRef = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)

  // Escape closes the dropdowns
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      setNotificationsOpen(false)
      setUserMenuOpen(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  // the sidebar refreshes every 30 seconds; announce what arrived
  const seen = useRef<Set<string> | null>(null)
  useEffect(() => {
    const ids = notifications.map((n: any) => n.id as string)
    if (!seen.current) {
      // the first load is not news
      if (ids.length) seen.current = new Set(ids)
      return
    }
    const fresh: any[] = notifications.filter((n: any) => !seen.current!.has(n.id))
    ids.forEach((id) => seen.current!.add(id))
    if (!fresh.length) return
    const title = fresh.length === 1 ? fresh[0].title : `${fresh.length} new alerts`
    toast(title, { description: fresh[0].message })
    if (sound !== false) beep()
    if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body: fresh[0].message })
  }, [notifications, sound])

  // Close dropdowns on click outside
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false)
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const crumbs = crumbsFor(pathname, useSearchParams().toString())
  const [isMac, setIsMac] = useState(false)
  useEffect(() => setIsMac(/Mac|iPhone|iPad/.test(navigator.platform)), [])
  const shortcut = isMac ? "⌘K" : "Ctrl K"

  return (
    <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between gap-2 border-b border-border bg-card px-3 lg:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <button type="button" onClick={onMenu} aria-label="Open menu" className="flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted md:hidden">
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          {crumbs.map((c, idx) => {
            const last = idx === crumbs.length - 1
            return (
              <div key={idx} className={cn("min-w-0 items-center gap-1.5", last ? "flex" : "hidden lg:flex")}>
                {idx > 0 && <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 lg:block" aria-hidden="true" />}
                {last ? (
                  <span aria-current="page" className="truncate font-semibold text-foreground">{c.label}</span>
                ) : c.href ? (
                  <Link href={c.href} prefetch={false} className="truncate hover:text-foreground">{c.label}</Link>
                ) : (
                  <span className="truncate">{c.label}</span>
                )}
              </div>
            )
          })}
        </nav>
      </div>

      {/* Center/Right Area: Command Bar & Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Search pages, orders, products and customers"
          className="flex h-10 w-10 items-center justify-center gap-2 rounded-xl border border-border bg-background text-sm text-muted-foreground hover:bg-muted sm:w-64 sm:justify-between sm:px-3 lg:w-80"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Search className="h-4 w-4 shrink-0" />
            <span className="hidden truncate sm:inline">Search or jump to…</span>
          </span>
          <kbd className="hidden rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] sm:inline">{shortcut}</kbd>
        </button>

        <Link href="/admin/orders/new" className="hidden h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 lg:flex">
          <Plus className="h-4 w-4" />
          New order
        </Link>

        {/* View Live Store */}
        <Link
          href="/"
          target="_blank"
          className="hidden lg:flex items-center gap-1.5 h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all shadow-2xs"
        >
          <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          <span>Live Store</span>
        </Link>

        {/* Notifications Dropdown */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotificationsOpen((v) => !v)}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-all shadow-2xs"
            aria-label="Notifications"
              aria-expanded={notificationsOpen}
          >
            <Bell className="w-4 h-4" />
            {badges.totalAlerts > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-extrabold text-white ring-2 ring-white">
                {badges.totalAlerts > 9 ? "9+" : badges.totalAlerts}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 rounded-2xl border border-slate-200/90 bg-white shadow-xl shadow-slate-200/60 overflow-hidden z-50 animate-in fade-in-50 zoom-in-95 duration-100">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50/70">
                <div className="flex items-center gap-2">
                  <span className="font-heading text-sm font-bold text-slate-900">
                    Store Alerts
                  </span>
                  {badges.totalAlerts > 0 && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                      {badges.totalAlerts} New
                    </span>
                  )}
                </div>
                <button
                  onClick={async () => {
                    await fetch("/api/admin/notifications", { method: "PATCH", body: JSON.stringify({ all: true }) })
                    fetchBadges()
                  }}
                  className="text-[11px] font-medium text-slate-500 hover:text-slate-800 ml-auto mr-3"
                >
                  Mark all read
                </button>
                <button
                  onClick={() => fetchBadges()}
                  className="text-[11px] font-medium text-sky-600 hover:text-sky-800"
                >
                  Refresh
                </button>
              </div>

              <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                    All clear! No pending alerts or stockouts.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <Link
                      key={n.id}
                      href={n.href}
                      onClick={() => {
                        setNotificationsOpen(false)
                        fetch("/api/admin/notifications", { method: "PATCH", body: JSON.stringify({ id: n.id }) }).then(() => fetchBadges())
                      }}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition-colors group"
                    >
                      <div
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ring-1",
                          n.severity === "danger"
                            ? "bg-rose-50 text-rose-600 ring-rose-200"
                            : n.severity === "warning"
                            ? "bg-amber-50 text-amber-600 ring-amber-200"
                            : "bg-sky-50 text-sky-600 ring-sky-200"
                        )}
                      >
                        {["order", "cart", "courier", "stuck"].includes(n.type) && <ShoppingCart className="w-4 h-4" />}
                        {n.type === "message" && <Bell className="w-4 h-4" />}
                        {n.type === "inventory" && <Package className="w-4 h-4" />}
                        {n.type === "return" && <RotateCcw className="w-4 h-4" />}
                        {n.type === "gift_card" && <CreditCard className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-900 group-hover:text-sky-600 transition-colors truncate">
                          {n.title}
                        </p>
                        <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                          {n.message}
                        </p>
                      </div>
                    </Link>
                  ))
                )}
              </div>

              <div className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-center">
                <Link
                  href="/admin/notifications"
                  onClick={() => setNotificationsOpen(false)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
                >
                  All alerts and settings →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User / Profile Menu */}
        <div ref={userRef} className="relative">
          <button
            onClick={() => setUserMenuOpen((v) => !v)}
            aria-label="Account menu"
            aria-expanded={userMenuOpen}
            className="flex items-center gap-2 h-10 pl-1 pr-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-all shadow-2xs"
          >
            <div className="flex h-6.5 w-6.5 items-center justify-center rounded-lg bg-primary text-[11px] font-extrabold text-white uppercase shadow-2xs">
              {email?.[0] ?? "A"}
            </div>
            <span className="hidden lg:block text-xs font-semibold text-slate-700 max-w-[110px] truncate">
              {email.split("@")[0]}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 overflow-hidden z-50 animate-in fade-in-50 zoom-in-95 duration-100">
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
                <p className="text-xs font-bold text-slate-900 truncate">{email}</p>
                <span className="inline-block mt-0.5 text-[11px] font-bold text-sky-600 uppercase tracking-wider">
                  Store Administrator
                </span>
              </div>
              <div className="p-1 space-y-0.5">
                <Link
                  href="/admin/settings"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <Settings className="w-4 h-4 text-slate-500" />
                  Store Settings
                </Link>
                <Link
                  href="/"
                  target="_blank"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-slate-500" />
                  Customer Storefront
                </Link>
              </div>
              <div className="border-t border-slate-100 p-1">
                <a
                  href="/api/auth/signout"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
