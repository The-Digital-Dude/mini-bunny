import prisma from "@/lib/prisma"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { getCustomerRisk } from "@/lib/customerRisk"
import ConfirmQueue from "./ConfirmQueue"

export const dynamic = "force-dynamic"

export default async function ConfirmOrdersPage() {
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" }, // whoever has waited longest is called first
      take: 50,
      include: { items: true, statusLogs: { where: { note: { startsWith: "Call:" } }, orderBy: { createdAt: "desc" } } },
    }),
    prisma.order.count({ where: { status: "PENDING" } }),
  ])
  const risks = await Promise.all(orders.map((o) => (o.shippingPhone ? getCustomerRisk(o.shippingPhone) : null)))

  return (
    <div className="space-y-6">
      <PageHeader title="To confirm" description="Call each new order before sending it. Oldest first." />
      <ConfirmQueue
        total={total}
        orders={orders.map((o, i) => ({
          id: o.id,
          number: o.orderNumber,
          name: o.shippingName ?? "",
          phone: o.shippingPhone ?? "",
          address: [o.shippingAddress, o.shippingArea, o.shippingDistrict].filter(Boolean).join(", "),
          total: Number(o.total),
          method: o.paymentMethod,
          placed: o.createdAt.toISOString(),
          items: o.items.map((x) => `${x.quantity} × ${x.productName}${x.size || x.color ? ` (${[x.size, x.color].filter(Boolean).join(", ")})` : ""}`),
          tries: o.statusLogs.length,
          lastTry: o.statusLogs[0]?.createdAt.toISOString() ?? null,
          delivered: risks[i]?.delivered ?? 0,
          failed: risks[i]?.returnedOrCancelled ?? 0,
          risk: risks[i]?.riskLevel ?? "NEW",
        }))}
      />
    </div>
  )
}
