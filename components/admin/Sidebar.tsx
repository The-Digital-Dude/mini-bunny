"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useState } from "react"
import { ChevronRight, PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAdminStore, type AdminBadges } from "@/store/useAdminStore"
import { DAILY, GROUPS, matchNav, type NavEntry } from "@/components/admin/nav"

const badgeCount = (badges: AdminBadges, entry: NavEntry) =>
  // an entry counts its own badge plus any different ones on its tabs
  [...new Set([entry.badge, ...(entry.tabs ?? []).map((t) => t.badge)])].reduce((sum, k) => sum + (k ? badges[k] || 0 : 0), 0)

export function Badge({ count, className }: { count: number; className?: string }) {
  if (!count) return null
  return (
    <span className={cn("shrink-0 rounded-full bg-warning-soft px-1.5 text-[11px] font-bold leading-5 text-warning ring-1 ring-warning-line", className)}>
      {count > 99 ? "99+" : count}
    </span>
  )
}

export function Sidebar({ isMobile = false, onClose }: { isMobile?: boolean; onClose?: () => void }) {
  const pathname = usePathname()
  const search = useSearchParams().toString()
  const { isSidebarCollapsed, toggleSidebar, badges } = useAdminStore()
  const match = matchNav(pathname, search)
  // groups the user opened or closed by hand; the current page's group is open by default
  const [toggled, setToggled] = useState<Record<string, boolean>>({})
  const collapsed = !isMobile && isSidebarCollapsed

  const link = (entry: NavEntry, nested = false) => {
    const active = match?.entry === entry
    const count = badgeCount(badges, entry)
    return (
      <Link
        key={entry.href}
        href={entry.href}
        prefetch={false}
        onClick={onClose}
        aria-current={active ? "page" : undefined}
        title={collapsed ? entry.label : undefined}
        aria-label={collapsed ? entry.label : undefined}
        className={cn(
          "relative flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors",
          collapsed && "mx-auto w-10 justify-center px-0",
          nested && !collapsed && "pl-4 text-[13px]",
          active ? "bg-secondary font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        <entry.icon className={cn("h-4 w-4 shrink-0", active && "text-bunny-blue")} aria-hidden="true" />
        {!collapsed && <span className="flex-1 truncate">{entry.label}</span>}
        <Badge count={count} className={collapsed ? "absolute -right-1 -top-1" : undefined} />
      </Link>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col select-none">
      <nav aria-label="Admin menu" className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
        {DAILY.map((e) => link(e))}
        <div className="!my-3 border-t border-border" />
        {GROUPS.map((group) => {
          const hasActive = match?.group === group
          const total = group.entries.reduce((n, e) => n + badgeCount(badges, e), 0)
          if (collapsed) {
            return (
              <Link
                key={group.label}
                href={group.entries[0].href}
                prefetch={false}
                title={group.label}
                aria-label={group.label}
                className={cn(
                  "relative mx-auto flex h-10 w-10 items-center justify-center rounded-xl",
                  hasActive ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <group.icon className="h-4 w-4" aria-hidden="true" />
                <Badge count={total} className="absolute -right-1 -top-1" />
              </Link>
            )
          }
          const open = toggled[group.label] ?? hasActive
          return (
            <div key={group.label}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setToggled((t) => ({ ...t, [group.label]: !open }))}
                className={cn(
                  "flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-sm transition-colors hover:bg-muted",
                  hasActive ? "font-semibold text-primary" : "text-muted-foreground"
                )}
              >
                <group.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="flex-1 text-left">{group.label}</span>
                {!open && <Badge count={total} />}
                <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-90")} aria-hidden="true" />
              </button>
              {open && <div className="mb-1 ml-3 space-y-0.5 border-l border-border pl-1.5">{group.entries.map((e) => link(e, true))}</div>}
            </div>
          )
        })}
      </nav>

      {!isMobile && (
        <div className="border-t border-border p-2">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? "Expand menu" : "Collapse menu"}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <><PanelLeftClose className="h-4 w-4" /> Collapse menu</>}
          </button>
        </div>
      )}
    </div>
  )
}
