import { withLinePhotos } from "@/lib/variantImage"
import prisma from "@/lib/prisma"
import { serialize } from "@/lib/utils"
import { notFound } from "next/navigation"
import OrderDetailsClient from "@/components/admin/OrderDetailsClient"
import { getCustomerRisk } from "@/lib/customerRisk"
import { getOrderWarnings } from "@/lib/orderRisk"
import OrderMessages from "@/components/store/OrderMessages"
import ReviewReminder from "@/components/admin/ReviewReminder"
import { AdminCard } from "@/components/admin/ui/AdminCard"
import { MessageSquare } from "lucide-react"

export const dynamic = "force-dynamic"

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const order = await prisma.order
    .findUnique({
      where: { id },
      include: {
        user: true,
        address: true,
        items: {
          include: {
            product: { include: { images: true } },
          },
        },
        payment: true,
        delivery: true,
        statusLogs: { orderBy: { createdAt: "desc" } },
      },
    })
    .catch(() => null)

  if (!order) {
    notFound()
  }
  withLinePhotos(order)

  const risk = await getCustomerRisk(order.shippingPhone).catch(() => null)
  const warnings = ["CANCELLED", "DELIVERED", "RETURNED"].includes(order.status) ? [] : await getOrderWarnings(order as any).catch(() => [])

  return (
    <div className="mx-auto max-w-6xl w-full space-y-6">
      {order.status === "DELIVERED" && <ReviewReminder order={{ id: order.id, orderNumber: order.orderNumber, shippingName: order.shippingName, shippingPhone: order.shippingPhone, email: order.user?.email || order.guestEmail }} />}

      <OrderDetailsClient
        initialOrder={serialize(order, { keepCost: true })}
        customerRisk={risk}
        orderWarnings={warnings}
      />

      <AdminCard
        title="Messages with the customer"
        description="Questions and replies about this order"
      >
        <OrderMessages orderId={order.id} isAdmin />
      </AdminCard>
    </div>
  )
}
