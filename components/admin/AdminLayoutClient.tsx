"use client"

import React, { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { Sidebar } from "@/components/admin/Sidebar"
import AdminTopbar from "@/components/admin/AdminTopbar"
import SectionTabs from "@/components/admin/SectionTabs"
import BottomBar from "@/components/admin/BottomBar"
import { CommandPalette } from "@/components/admin/CommandPalette"
import { ConfirmHost } from "@/components/admin/ui/ConfirmDialog"
import { BunnyIcon } from "@/components/store/BunnyLogo"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { useAdminStore } from "@/store/useAdminStore"
import { cn } from "@/lib/utils"

function Brand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Link href="/admin" aria-label="Mini Bunny admin home" className={cn("flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-4", collapsed && "justify-center px-0")}>
      <BunnyIcon className="h-9 w-9 shrink-0" />
      {!collapsed && (
        <span className="leading-tight">
          <span className="block font-heading text-base font-extrabold tracking-tight text-primary">
            <span className="text-pink-600">mini</span> bunny
          </span>
          <span className="block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Admin</span>
        </span>
      )}
    </Link>
  )
}

export default function AdminLayoutClient({
  email,
  children,
}: {
  email: string
  children: React.ReactNode
}) {
  const { isSidebarCollapsed, setSidebarCollapsed, fetchBadges } = useAdminStore()
  const [mounted, setMounted] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      if (localStorage.getItem("minibunny_admin_sidebar_collapsed") === "1") setSidebarCollapsed(true)
    } catch {}
  }, [setSidebarCollapsed])

  useEffect(() => {
    fetchBadges()
    const interval = setInterval(fetchBadges, 30000)
    return () => clearInterval(interval)
  }, [fetchBadges])

  const collapsed = mounted ? isSidebarCollapsed : false

  return (
    <div className="admin-theme flex h-dvh w-full overflow-hidden bg-background font-sans text-foreground antialiased print:block print:h-auto print:overflow-visible">
      <Suspense>
        <CommandPalette />
      </Suspense>

      <aside className={cn("hidden shrink-0 flex-col overflow-hidden border-r border-border bg-card transition-[width] duration-200 md:flex print:!hidden", collapsed ? "w-[68px]" : "w-[240px]")}>
        <Brand collapsed={collapsed} />
        <div className="min-h-0 flex-1">
          <Suspense>
            <Sidebar />
          </Suspense>
        </div>
      </aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[280px] gap-0 p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Brand />
          <div className="min-h-0 flex-1">
            <Suspense>
              <Sidebar isMobile onClose={() => setMenuOpen(false)} />
            </Suspense>
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden print:overflow-visible">
        <div className="print:hidden">
          <Suspense>
            <AdminTopbar email={email} onMenu={() => setMenuOpen(true)} />
          </Suspense>
        </div>
        <main className="flex-1 overflow-y-auto print:overflow-visible">
          <div className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8">
            <Suspense>
              <SectionTabs />
            </Suspense>
            {children}
          </div>
        </main>
        <Suspense>
          <BottomBar onMenu={() => setMenuOpen(true)} />
        </Suspense>
      </div>

      <ConfirmHost />
    </div>
  )
}
