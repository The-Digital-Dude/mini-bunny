import Link from "next/link"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"

export const dynamic = "force-dynamic"
const SIZE = 30
const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"]

export default async function StaffOrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  // checked in the page too: a layout is not run again on every navigation
  const session = await auth()
  if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role)) redirect("/")
  const { q = "", status = "", page: p } = await searchParams
  const page = Math.max(1, parseInt(p || "1") || 1)
  const where: any = {
    ...(STATUSES.includes(status) ? { status } : {}),
    ...(q ? { OR: [{ orderNumber: { contains: q, mode: "insensitive" } }, { shippingName: { contains: q, mode: "insensitive" } }, { shippingPhone: { contains: q } }] } : {}),
  }
  const [orders, total] = await Promise.all([
    prisma.order.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * SIZE, take: SIZE, select: { id: true, orderNumber: true, shippingName: true, shippingPhone: true, status: true, total: true } }),
    prisma.order.count({ where }),
  ])
  const href = (n: number) => `/staff?${new URLSearchParams({ q, status, page: String(n) })}`
  return (
    <div className="space-y-3 text-sm">
      <form className="flex gap-2">
        <input name="q" defaultValue={q} autoComplete="off" placeholder="Order, name or phone" aria-label="Search orders" className="h-10 flex-1 rounded-xl border border-slate-200 px-3" />
        <select name="status" defaultValue={status} aria-label="Status" className="h-10 rounded-xl border border-slate-200 px-2">
          <option value="">All</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="h-10 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">Search</button>
      </form>
      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {orders.map((o) => (
          <Link key={o.id} href={`/staff/orders/${o.id}`} className="flex justify-between gap-3 p-3 hover:bg-slate-50">
            <span><b>{o.orderNumber}</b><br />{o.shippingName} · {o.shippingPhone}</span>
            <span className="text-right">{o.status}<br />৳{Number(o.total).toLocaleString("en-BD")}</span>
          </Link>
        ))}
        {!orders.length && <p className="p-4 text-slate-500">No orders.</p>}
      </div>
      <div className="flex justify-between">
        {page > 1 ? <Link className="underline" href={href(page - 1)}>Previous</Link> : <span />}
        {page * SIZE < total && <Link className="underline" href={href(page + 1)}>Next</Link>}
      </div>
    </div>
  )
}
