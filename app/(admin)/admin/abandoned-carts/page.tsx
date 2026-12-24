import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { pageSize } from "@/lib/pageSize"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import AdminPagination from "@/components/admin/AdminPagination"
import { buildWaLink } from "@/lib/whatsapp"
import { APP_URL } from "@/lib/appUrl"
import { cartReminderSettings, fillReminder, itemSummary } from "@/lib/cartReminder"

export const dynamic = "force-dynamic"

export default async function AbandonedCartsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const session = await requireAdmin()
  if (!session) redirect("/login")

  const { page: pageParam } = await searchParams
  const PAGE_SIZE = pageSize(((await searchParams) as { size?: string }).size)
  const page = Math.max(1, parseInt(pageParam || "1") || 1)

  const [carts, cartCount, allAgg, recoveredAgg] = await Promise.all([
    prisma.abandonedCart.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.abandonedCart.count(),
    prisma.abandonedCart.aggregate({ _sum: { subtotal: true } }),
    prisma.abandonedCart.aggregate({ where: { recoveredAt: { not: null } }, _count: true, _sum: { subtotal: true } }),
  ])
  const text = cartReminderSettings(await prisma.setting.findMany({ where: { key: { startsWith: "abandoned_" } } }))
  const totalPages = Math.ceil(cartCount / PAGE_SIZE)
  const total = Number(allAgg._sum.subtotal ?? 0)
  const recovered = { length: recoveredAgg._count }
  const recoveredTotal = Number(recoveredAgg._sum.subtotal ?? 0)

  return (
    <div className="space-y-6">
      <PageHeader title="Abandoned carts" description="Carts left without finishing checkout." />

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border p-4 bg-card">
          <p className="text-sm text-muted-foreground">Total Abandoned</p>
          <p className="text-2xl font-bold mt-1">{cartCount}</p>
          <p className="text-xs text-muted-foreground mt-0.5">৳{total.toLocaleString()} at stake</p>
        </div>
        <div className="rounded-lg border p-4 bg-card">
          <p className="text-sm text-muted-foreground">Recovered</p>
          <p className="text-2xl font-bold mt-1 text-success">{recovered.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5">৳{recoveredTotal.toLocaleString()} recovered</p>
        </div>
        <div className="rounded-lg border p-4 bg-card">
          <p className="text-sm text-muted-foreground">Recovery Rate</p>
          <p className="text-2xl font-bold mt-1">{cartCount > 0 ? Math.round(recovered.length / cartCount * 100) : 0}%</p>
        </div>
      </div>

      <div className="rounded-md border bg-card overflow-x-auto">
        <table className="admin-table-cards w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Contact</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Items</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Value</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Reminders</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Date</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Remind</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {carts.length === 0 && <tr><td colSpan={7} className="text-center text-muted-foreground py-8">No abandoned carts yet</td></tr>}
            {carts.map(cart => {
              const items = JSON.parse(cart.items as string || "[]") as any[]
              const emailsSent = [cart.email1SentAt, cart.email2SentAt, cart.email3SentAt].filter(Boolean).length
              return (
                <tr key={cart.id} className="hover:bg-muted/10">
                  <td className="px-4 py-3">
                    {cart.name && <div className="font-medium">{cart.name}</div>}
                    <div>{cart.phone || cart.email || <span className="text-muted-foreground">Anonymous</span>}</div>
                    {cart.phone && cart.email && <div className="text-xs text-muted-foreground">{cart.email}</div>}
                  </td>
                  <td data-label="Items" className="px-4 py-3 text-muted-foreground">{items.length} item(s)</td>
                  <td data-label="Value" className="px-4 py-3 font-mono font-medium">৳{Number(cart.subtotal).toLocaleString()}</td>
                  <td data-label="Reminders" className="px-4 py-3">{emailsSent}/3</td>
                  <td data-label="Status" className="px-4 py-3">
                    <Badge variant={cart.recoveredAt ? "default" : "secondary"}>
                      {cart.recoveredAt ? "Recovered" : "Abandoned"}
                    </Badge>
                  </td>
                  <td data-label="Date" className="px-4 py-3 text-muted-foreground">{new Date(cart.createdAt).toLocaleDateString()}</td>
                  <td data-label="Remind" className="px-4 py-3">
                    {cart.phone && !cart.recoveredAt ? (
                      <a
                        href={buildWaLink(cart.phone, fillReminder(text.abandoned_whatsapp_message, {
                          name: cart.name || "there",
                          items: itemSummary(items),
                          total: Number(cart.subtotal).toLocaleString(),
                          link: `${APP_URL}/checkout?recover=${cart.sessionId}`,
                        }))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-primary underline"
                      >
                        WhatsApp
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <AdminPagination page={page} totalPages={totalPages} basePath="/admin/abandoned-carts" />
      </div>
    </div>
  )
}
