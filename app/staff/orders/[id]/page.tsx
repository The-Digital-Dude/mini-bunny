import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { StatusBadge, statusLabel } from "@/components/admin/ui/StatusBadge"
import { codAmountFor } from "@/lib/codAmount"
import { notFound, redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"
import WhatsAppTemplates from "@/components/admin/WhatsAppTemplates"
import StaffActions from "./StaffActions"

export const dynamic = "force-dynamic"

export default async function StaffOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role)) redirect("/")
  const order = await prisma.order.findUnique({ where: { id: (await params).id }, include: { items: true, delivery: true } })
  if (!order) notFound()
  // only what the message buttons need is sent to the browser
  const forMessages = {
    orderNumber: order.orderNumber, shippingName: order.shippingName, shippingPhone: order.shippingPhone,
    shippingAddress: order.shippingAddress, total: Number(order.total),
    items: order.items.map((i) => ({ productName: i.productName, quantity: i.quantity })),
    delivery: { trackingCode: order.delivery?.trackingCode || "" },
  }
  return (
    <div className="space-y-4">
    <PageHeader title={order.orderNumber} backHref="/staff" className="mb-0" />
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4 text-sm">
      <p className="flex justify-between text-base"><b>Status</b><StatusBadge status={order.status} /></p>
      <div>
        <p className="font-semibold">{order.shippingName}</p>
        <p><a className="inline-flex min-h-10 items-center underline" href={`tel:${order.shippingPhone}`}>{order.shippingPhone}</a></p>
        <p>{[order.shippingAddress, order.shippingArea, order.shippingDistrict].filter(Boolean).join(", ")}</p>
        {order.note && <p className="mt-1 rounded-lg bg-warning-soft p-2">{order.note}</p>}
      </div>
      <div className="divide-y divide-border border-y border-border">
        {order.items.map((i) => (
          <p key={i.id} className="flex justify-between py-1.5">
            <span>{i.productName} {[i.color, i.size].filter((x) => x && x !== "Default").join(" / ")}</span>
            <span>× {i.quantity}</span>
          </p>
        ))}
      </div>
      <p className="font-bold">Total ৳{Number(order.total).toLocaleString("en-BD")} · {statusLabel(order.paymentStatus)}</p>
      {order.delivery?.consignmentId && <p>{statusLabel(order.delivery.courier)} · {order.delivery.consignmentId}</p>}
      <WhatsAppTemplates order={forMessages} />
      <StaffActions
        id={order.id}
        status={order.status}
        booked={!!order.delivery?.consignmentId}
        parcel={{ orderNumber: order.orderNumber, shippingName: order.shippingName, shippingPhone: order.shippingPhone, shippingAddress: order.shippingAddress, shippingArea: order.shippingArea, shippingDistrict: order.shippingDistrict }}
        cod={codAmountFor(order)}
      />
    </div>
    </div>
  )
}
