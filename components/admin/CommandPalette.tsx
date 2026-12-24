"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { Search, Loader2, ShoppingCart, PackagePlus, ShieldAlert, Package, User, X, type LucideIcon } from "lucide-react"
import { useAdminStore } from "@/store/useAdminStore"
import { allPages } from "@/components/admin/nav"
import { cn } from "@/lib/utils"

type SearchResult = { type: "order" | "product" | "customer"; id: string; label: string; sub: string; href: string }
type Item = { key: string; section: string; label: string; sub?: string; href: string; icon: LucideIcon; keywords?: string }

const ACTIONS: Item[] = [
  { key: "a-order", section: "Quick actions", label: "New order", href: "/admin/orders/new", icon: ShoppingCart, keywords: "create" },
  { key: "a-product", section: "Quick actions", label: "Add product", href: "/admin/products/new", icon: PackagePlus, keywords: "create new" },
  { key: "a-check", section: "Quick actions", label: "Check a phone number", href: "/admin/fraud-checker", icon: ShieldAlert, keywords: "fraud" },
]
const PAGES: Item[] = allPages().map((p) => ({ ...p, key: p.href, section: p.section }))
const RESULT_ICON = { order: ShoppingCart, product: Package, customer: User }

export function CommandPalette() {
  const router = useRouter()
  const { isCommandPaletteOpen: open, setCommandPaletteOpen: setOpen } = useAdminStore()
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen(!useAdminStore.getState().isCommandPaletteOpen)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [setOpen])

  useEffect(() => {
    if (!open) {
      setQuery("")
      setResults([])
    }
    setSelected(0)
  }, [open])

  // Live search of orders, products and customers
  useEffect(() => {
    setSelected(0)
    setResults([])
    if (query.trim().length < 2) {
      setLoading(false)
      return
    }
    const ctrl = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/admin/search?q=${encodeURIComponent(query)}`, { signal: ctrl.signal })
        if (res.ok) setResults((await res.json()).results || [])
      } catch {
        // superseded by the next keystroke
      } finally {
        if (!ctrl.signal.aborted) setLoading(false)
      }
    }, 200)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [query])

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (i: Item) => words.every((w) => `${i.label} ${i.section} ${i.keywords ?? ""}`.toLowerCase().includes(w))
  // pages first, so a page name plus Enter goes there even if records also match
  const items: Item[] = [
    ...[...ACTIONS, ...PAGES].filter(matches),
    ...results.map((r) => ({ key: `${r.type}-${r.id}`, section: "Search results", label: r.label, sub: r.sub, href: r.href, icon: RESULT_ICON[r.type] })),
  ]
  const current = Math.min(selected, items.length - 1)

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" })
  }, [current])

  const go = (href: string) => {
    setOpen(false)
    router.push(href)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      if (items.length) setSelected((current + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length)
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault()
      if (items[current]) go(items[current].href)
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => setOpen(v)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-sm" />
        <DialogPrimitive.Popup className="fixed left-1/2 top-16 z-50 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-popover shadow-2xl sm:top-24">
          <DialogPrimitive.Title className="sr-only">Search and jump to a page</DialogPrimitive.Title>
          <div className="flex items-center gap-3 border-b border-border px-4 py-3">
            {loading ? <Loader2 className="h-5 w-5 shrink-0 animate-spin text-bunny-blue" /> : <Search className="h-5 w-5 shrink-0 text-muted-foreground" />}
            <input
              autoFocus
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-list"
              aria-activedescendant={items[current] ? `palette-${current}` : undefined}
              aria-label="Search pages, orders, products and customers"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Search orders, products, customers or pages…"
              className="min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground sm:text-sm"
            />
            <DialogPrimitive.Close aria-label="Close search" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>

          <div id="palette-list" ref={listRef} role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
            {!items.length && <p className="px-3 py-8 text-center text-sm text-muted-foreground">{loading ? "Searching…" : "Nothing found."}</p>}
            {items.map((item, i) => (
              <div key={item.key} role="presentation">
                {item.section !== items[i - 1]?.section && (
                  <p className="px-3 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{item.section}</p>
                )}
                <div
                  id={`palette-${i}`}
                  role="option"
                  aria-selected={i === current}
                  onMouseMove={() => setSelected(i)}
                  onClick={() => go(item.href)}
                  className={cn("flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 py-1.5 text-sm", i === current && "bg-secondary text-primary")}
                >
                  <item.icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="truncate font-medium">{item.label}</span>
                  {item.sub && <span className="ml-auto truncate text-xs text-muted-foreground">{item.sub}</span>}
                </div>
              </div>
            ))}
          </div>

          <p className="hidden border-t border-border bg-muted px-4 py-2 text-xs text-muted-foreground sm:block">↑ ↓ to move · Enter to open · Esc to close</p>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
