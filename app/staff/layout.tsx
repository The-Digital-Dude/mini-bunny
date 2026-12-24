import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { BunnyIcon } from "@/components/store/BunnyLogo"
import { ConfirmHost } from "@/components/admin/ui/ConfirmDialog"
import "@/app/admin-theme.css"

export const dynamic = "force-dynamic"

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role)) redirect("/")
  return (
    <div className="admin-theme min-h-screen bg-background text-foreground">
      <header className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
        <Link href="/staff" className="flex items-center gap-2 font-heading font-bold text-primary">
          <BunnyIcon className="h-8 w-8" />
          Mini Bunny · Orders
        </Link>
        <span className="truncate text-xs text-muted-foreground">{session.user.email}</span>
      </header>
      <main className="mx-auto max-w-3xl p-4">{children}</main>
      <ConfirmHost />
    </div>
  )
}
