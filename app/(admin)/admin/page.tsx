import Link from "next/link"
import {
  AlertTriangle, ClipboardCheck, CreditCard, MessageCircle, Package, PackagePlus, RotateCcw,
  ShieldCheck, ShoppingCart, TrendingUp, Truck, Upload, Wallet, Banknote,
} from "lucide-react"
import prisma from "@/lib/prisma"
import RevenueChart from "@/components/admin/RevenueChart"
import { StatCard } from "@/components/admin/ui/StatCard"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { AdminCard } from "@/components/admin/ui/AdminCard"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { Button } from "@/components/admin/ui/Button"
import { dashboardCards } from "@/lib/dashboardCards"

export const dynamic = "force-dynamic"

const DAY = 86_400_000
const dhakaDay = (d: Date) => new Date(d.getTime() + 6 * 3600_000).toISOString().slice(0, 10)
const money = (n: number) => `৳${Math.round(n).toLocaleString("en-BD")}`

export default async function DashboardPage() {
  const now = new Date()
  const today = dhakaDay(now)
  const todayStart = new Date(`${today}T00:00:00+06:00`)
  const weekStart = new Date(todayStart.getTime() - 6 * DAY)
  const monthStart = new Date(`${today.slice(0, 8)}01T00:00:00+06:00`)
  const sale = { notIn: ["CANCELLED", "RETURNED"] as ("CANCELLED" | "RETURNED")[] }

  const [toConfirm, toBook, reviews, questions, lowStock, soldOut, returns, giftCards, weekOrders, todaySum, monthSum, top, recent, cards] = await Promise.all([
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.count({ where: { status: { in: ["CONFIRMED", "PROCESSING"] }, channel: "WEBSITE", OR: [{ delivery: { is: null } }, { delivery: { is: { consignmentId: null } } }] } }),
    prisma.review.count({ where: { isApproved: false } }),
    prisma.reviewQA.count({ where: { answer: null } }),
    prisma.productVariant.count({ where: { stock: { gt: 0, lte: 5 }, product: { isActive: true } } }),
    prisma.productVariant.count({ where: { stock: 0, product: { isActive: true } } }),
    prisma.returnRequest.count({ where: { status: "PENDING" } }),
    prisma.giftCard.count({ where: { paymentStatus: "PENDING_VERIFICATION" } }),
    prisma.order.findMany({ where: { createdAt: { gte: weekStart }, status: sale }, select: { createdAt: true, total: true } }),
    prisma.order.aggregate({ where: { createdAt: { gte: todayStart }, status: sale }, _sum: { total: true }, _count: true }),
    prisma.order.aggregate({ where: { createdAt: { gte: monthStart }, status: sale }, _sum: { total: true }, _count: true }),
    prisma.orderItem.groupBy({ by: ["productName"], where: { order: { createdAt: { gte: new Date(todayStart.getTime() - 29 * DAY) }, status: sale } }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
    prisma.order.findMany({ take: 6, orderBy: { createdAt: "desc" }, select: { id: true, orderNumber: true, status: true, total: true, shippingName: true, createdAt: true } }),
    dashboardCards(now),
  ])

  const week = Array.from({ length: 7 }, (_, i) => {
    const day = dhakaDay(new Date(weekStart.getTime() + i * DAY))
    return {
      name: new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }),
      total: weekOrders.filter((o) => dhakaDay(o.createdAt) === day).reduce((s, o) => s + Number(o.total), 0),
    }
  })

  const tasks = [
    { title: "Orders to confirm", value: toConfirm, icon: ClipboardCheck, href: "/admin/orders?status=PENDING", color: "warning" as const },
    { title: "Parcels to book", value: toBook, icon: Truck, href: "/admin/orders?status=CONFIRMED", color: "info" as const },
    { title: "Reviews and questions", value: reviews + questions, icon: MessageCircle, href: questions ? "/admin/qa" : "/admin/reviews", color: "info" as const },
    { title: "Sold out / running low", value: `${soldOut} / ${lowStock}`, icon: AlertTriangle, href: "/admin/reorder", color: soldOut ? ("danger" as const) : ("neutral" as const) },
    ...(returns ? [{ title: "Return requests", value: returns, icon: RotateCcw, href: "/admin/returns", color: "warning" as const }] : []),
    ...(giftCards ? [{ title: "Gift cards to verify", value: giftCards, icon: CreditCard, href: "/admin/gift-cards", color: "warning" as const }] : []),
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Home"
        description={now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Dhaka" })}
        actions={
          <>
            <Button href="/admin/pos"><ShoppingCart className="h-4 w-4" />New sale</Button>
            <Button href="/admin/products/new" variant="secondary"><PackagePlus className="h-4 w-4" />Add product</Button>
            <Button href="/admin/fraud-checker" variant="secondary"><ShieldCheck className="h-4 w-4" />Check a number</Button>
            <Button href="/admin/orders/import" variant="secondary"><Upload className="h-4 w-4" />Import orders</Button>
          </>
        }
      />

      <section aria-labelledby="today" className="space-y-3">
        <h2 id="today" className="font-heading text-base font-bold">Today&apos;s tasks</h2>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {tasks.map((t) => <StatCard key={t.title} {...t} />)}
        </div>
      </section>

      <section aria-labelledby="money" className="space-y-3">
        <h2 id="money" className="font-heading text-base font-bold">Money</h2>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard title="Sales today" value={money(Number(todaySum._sum.total || 0))} sub={`${todaySum._count} orders`} icon={TrendingUp} color="success" href="/admin/orders" />
          <StatCard title="Sales this month" value={money(Number(monthSum._sum.total || 0))} sub={`${monthSum._count} orders`} icon={Banknote} href="/admin/reports" />
          <StatCard title="Profit from today's orders" value={money(cards.profit.today)} sub={cards.profit.costMissing ? "Some cost prices are missing" : "Before courier fees"} icon={Package} color={cards.profit.today < 0 ? "danger" : "success"} href="/admin/profit" />
          <StatCard title="Profit this month" value={money(cards.profit.month)} sub={cards.profit.costMissing ? "Some cost prices are missing" : "Delivered orders less costs"} icon={Package} color={cards.profit.month < 0 ? "danger" : "success"} href="/admin/profit" />
          <StatCard title="COD on the way" value={money(cards.cod.onRoad)} sub={`${money(cards.cod.delivered)} delivered, not marked paid`} icon={Wallet} href="/admin/cod" />
          <StatCard title="Customer dues" value={money(cards.dues.total)} sub={`${cards.dues.count} orders`} icon={CreditCard} href="/admin/dues" />
          <StatCard title="Returns this month" value={`${cards.returns.rate}%`} sub={`${cards.returns.returned} of ${cards.returns.finished} parcels`} icon={RotateCcw} color={cards.returns.rate >= 15 ? "danger" : "neutral"} href="/admin/orders?status=RETURNED" />
          <StatCard title="Products missing info" value={`${cards.missing.noPhoto} / ${cards.missing.noCost}`} sub="No photo / no cost price" icon={AlertTriangle} href="/admin/products" />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <AdminCard title="Best sellers, last 7 days">
          {cards.best.length === 0 ? <p className="text-sm text-muted-foreground">No sales this week.</p> : (
            <ul className="space-y-2 text-sm">
              {cards.best.map((p) => (
                <li key={p.id}><Link href={`/admin/products/${p.id}/edit`} className="flex justify-between gap-3 hover:underline"><span className="truncate">{p.name}</span><span className="shrink-0 text-muted-foreground">{p.sold} sold, {p.stock} left</span></Link></li>
              ))}
            </ul>
          )}
        </AdminCard>
        <AdminCard title={`Reorder now (${cards.reorder.count})`} actions={<Button href="/admin/reorder" variant="ghost" size="sm">View all</Button>}>
          {cards.reorder.rows.length === 0 ? <p className="text-sm text-muted-foreground">Nothing is running out.</p> : (
            <ul className="space-y-2 text-sm">
              {cards.reorder.rows.map((r) => (
                <li key={r.id} className="flex justify-between gap-3"><span className="truncate">{r.name}</span><span className="shrink-0 text-muted-foreground">{r.stock} left, order {r.suggested}</span></li>
              ))}
            </ul>
          )}
        </AdminCard>
        <AdminCard title={`Unfinished carts (${cards.carts.count})`} actions={<Button href="/admin/abandoned-carts" variant="ghost" size="sm">View all</Button>}>
          {cards.carts.rows.length === 0 ? <p className="text-sm text-muted-foreground">None in the last 7 days.</p> : (
            <ul className="space-y-2 text-sm">
              {cards.carts.rows.map((c) => (
                <li key={c.id} className="flex justify-between gap-3"><span className="truncate">{c.name}, {money(c.total)}</span><span className="flex shrink-0 items-center gap-3">
                    <a href={`tel:${c.phone}`} className="font-semibold text-bunny-blue">{c.phone}</a>
                    <a href={c.whatsapp} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${c.name}`} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border hover:border-primary"><MessageCircle className="h-4 w-4" /></a>
                  </span></li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <AdminCard className="lg:col-span-3" title="Sales, last 7 days">
          <RevenueChart data={week} />
        </AdminCard>
        <AdminCard className="lg:col-span-2" title="Top products, last 30 days">
          {top.length === 0 ? <p className="text-sm text-muted-foreground">No sales yet.</p> : (
            <ul className="space-y-3">
              {top.map((p) => {
                const sold = p._sum.quantity || 0
                return (
                  <li key={p.productName} className="space-y-1">
                    <p className="flex justify-between gap-3 text-sm"><span className="truncate">{p.productName}</span><span className="shrink-0 font-semibold">{sold}</span></p>
                    <div className="h-1.5 rounded-full bg-muted" aria-hidden><div className="h-1.5 rounded-full bg-bunny-blue" style={{ width: `${(sold / (top[0]._sum.quantity || 1)) * 100}%` }} /></div>
                  </li>
                )
              })}
            </ul>
          )}
        </AdminCard>
      </div>

      <AdminCard title="Latest orders" noPadding actions={<Button href="/admin/orders" variant="ghost" size="sm">View all</Button>}>
        {recent.length === 0 ? <p className="p-5 text-sm text-muted-foreground">No orders yet.</p> : (
          <ul className="divide-y divide-border">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-muted">
                  <span className="min-w-0">
                    <span className="font-semibold">{o.orderNumber}</span> <StatusBadge status={o.status} size="sm" />
                    <span className="block truncate text-muted-foreground">{o.shippingName}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-semibold">{money(Number(o.total))}</span>
                    <span className="text-xs text-muted-foreground">{o.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" })}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
    </div>
  )
}
