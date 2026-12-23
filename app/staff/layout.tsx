import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role)) redirect("/")
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <Link href="/staff" className="font-bold">Mini Bunny · Orders</Link>
        <span className="text-xs text-slate-500">{session.user.email}</span>
      </header>
      <main className="mx-auto max-w-3xl p-4">{children}</main>
    </div>
  )
}
