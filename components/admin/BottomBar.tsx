"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Menu } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAdminStore } from "@/store/useAdminStore"
import { DAILY, matchNav } from "@/components/admin/nav"
import { Badge } from "@/components/admin/Sidebar"

const ITEMS = ["/admin", "/admin/orders", "/admin/pos", "/admin/products"].map((h) => DAILY.find((e) => e.href === h)!)

const itemClass = "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold"

/** Phone navigation: Home, Orders, New sale, Products, Menu. */
export default function BottomBar({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname()
  const match = matchNav(pathname, useSearchParams().toString())
  const badges = useAdminStore((s) => s.badges)
  return (
    <nav aria-label="Quick navigation" className="flex shrink-0 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
      {ITEMS.map((item) => {
        const active = match?.entry === item
        return (
          <Link key={item.href} href={item.href} prefetch={false} aria-current={active ? "page" : undefined}
            className={cn(itemClass, active ? "text-primary" : "text-muted-foreground")}>
            <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", active && "bg-secondary")}>
              <item.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            {item.label}
            {item.badge && <Badge count={badges[item.badge]} className="absolute right-2 top-0.5" />}
          </Link>
        )
      })}
      <button type="button" onClick={onMenu} className={cn(itemClass, match && !ITEMS.includes(match.entry) ? "text-primary" : "text-muted-foreground")}>
        <span className="flex h-7 w-12 items-center justify-center"><Menu className="h-5 w-5" aria-hidden="true" /></span>
        Menu
      </button>
    </nav>
  )
}
