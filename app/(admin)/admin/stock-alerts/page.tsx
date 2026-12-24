import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import LoadOlder, { listLimit } from "@/components/admin/LoadOlder"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Bell, Package } from "lucide-react"
import StockAlertActions from "./StockAlertActions"

export const dynamic = "force-dynamic"

export default async function StockAlertsPage({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  const limit = listLimit((await searchParams).limit, 200)
  const session = await auth()
  if (!session?.user || session.user.role !== "ADMIN") redirect("/")

  const alerts = await prisma.stockAlert.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      variant: {
        include: {
          product: { select: { id: true, name: true, slug: true } },
        },
      },
    },
  }).catch(() => [])

  const pending = alerts.filter(a => !a.notified)
  const notified = alerts.filter(a => a.notified)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Back-in-stock requests"
        description="Customers waiting to hear when stock returns."
        badge={<StatusBadge status="PENDING" label={`${pending.length} waiting`} />}
      />

      {/* Pending alerts */}
      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">Waiting for Stock ({pending.length})</h2>
        </div>

        {pending.length === 0 ? (
          <div className="py-16 text-center">
            <Package className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No pending alerts</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {pending.map(alert => (
              <div key={alert.id} className="flex items-center gap-4 px-5 py-3">
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/admin/products/${alert.variant?.product?.id}`}
                    className="text-sm font-semibold text-foreground hover:text-warning transition-colors truncate block"
                  >
                    {alert.variant?.product?.name ?? "Unknown product"}
                  </Link>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {alert.variant?.size} / {alert.variant?.color}
                    {alert.variant?.sku ? ` · SKU: ${alert.variant.sku}` : ""}
                  </p>
                </div>
                <div className="text-sm text-foreground shrink-0">{alert.email}</div>
                <div className="text-xs text-muted-foreground shrink-0">
                  {new Date(alert.createdAt).toLocaleDateString("en-BD")}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs font-bold uppercase tracking-wider border rounded-full px-2 py-0.5 ${
                    (alert.variant?.stock ?? 0) > 0
                      ? "bg-success-soft text-success border-success-line"
                      : "bg-danger-soft text-danger border-danger-line"
                  }`}>
                    {(alert.variant?.stock ?? 0) > 0 ? `${alert.variant!.stock} in stock` : "Out of stock"}
                  </span>
                  <StockAlertActions alertId={alert.id} email={alert.email} inStock={(alert.variant?.stock ?? 0) > 0} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Already notified */}
      {notified.length > 0 && (
        <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="text-sm font-bold text-foreground">Already Notified ({notified.length})</h2>
          </div>
          <div className="divide-y divide-border">
            {notified.slice(0, 50).map(alert => (
              <div key={alert.id} className="flex items-center gap-4 px-5 py-3 opacity-60">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {alert.variant?.product?.name ?? "Unknown"} — {alert.variant?.size}/{alert.variant?.color}
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">{alert.email}</div>
                <div className="text-xs text-muted-foreground">
                  Notified
                </div>
                <span className="text-xs font-bold uppercase tracking-wider border rounded-full px-2 py-0.5 bg-muted text-muted-foreground border-border">
                  Notified
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      <LoadOlder shown={alerts.length} limit={limit} step={200} />
    </div>
  )
}
