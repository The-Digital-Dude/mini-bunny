"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { useAdminStore } from "@/store/useAdminStore"
import { tabsFor } from "@/components/admin/nav"
import { Badge } from "@/components/admin/Sidebar"

/** Tab bar shared by merged pages. Rendered by the admin layout; pages do nothing. */
export default function SectionTabs() {
  const pathname = usePathname()
  const search = useSearchParams().toString()
  const badges = useAdminStore((s) => s.badges)
  const current = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    current.current?.scrollIntoView({ block: "nearest", inline: "center" })
  }, [pathname])

  const group = tabsFor(pathname, search)
  if (!group) return null

  return (
    <div className="mb-6 print:hidden">
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group.title}</p>
      <nav aria-label={group.title} className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-border">
        {group.tabs.map((tab) => {
          const active = tab.href === group.active
          return (
            <Link
              key={tab.href}
              ref={active ? current : undefined}
              href={tab.href}
              prefetch={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-sm transition-colors focus-visible:!-outline-offset-2",
                active ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
              <Badge count={tab.badge ? badges[tab.badge] : 0} />
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
