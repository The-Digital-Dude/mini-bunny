import { statusLabel } from "@/components/admin/ui/StatusBadge"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"
import CustomerNote from "./CustomerNote"

export const dynamic = "force-dynamic"

const box = "rounded-2xl border border-border bg-card p-4 text-sm"

/** Everything about one phone number: orders, returns, cancellations and your note. */
export default async function CustomerProfilePage({ params }: { params: Promise<{ phone: string }> }) {
  const session = await auth()
  if ((session?.user as any)?.role !== "ADMIN") redirect("/login")
  const phone = decodeURIComponent((await params).phone).replace(/\D/g, "").replace(/^880/, "0")
  if (!/^01\d{9}$/.test(phone)) notFound()

  const [orders, note] = await Promise.all([
    prisma.order.findMany({ where: { shippingPhone: phone }, include: { items: true }, orderBy: { createdAt: "desc" } }),
    prisma.setting.findUnique({ where: { key: `customer_note:${phone}` } }),
  ])
  const count = (...s: string[]) => orders.filter((o) => s.includes(o.status)).length
  const delivered = count("DELIVERED", "PARTIALLY_DELIVERED")
  const spent = orders.reduce((sum, o) => sum + (o.status === "DELIVERED" ? Number(o.total) : o.status === "PARTIALLY_DELIVERED" ? Number(o.partialCollectedAmount || 0) : 0), 0)
  const names = [...new Set(orders.map((o) => o.shippingName))]
  const addresses = [...new Set(orders.map((o) => o.shippingAddress).filter(Boolean))]

  return (
    <div className="space-y-4">
      <PageHeader
        title={names[0] || phone}
        backHref="/admin/customers"
        badge={<>
          {delivered >= 2 && <StatusBadge status="DELIVERED" label="Repeat buyer" />}
          {count("RETURNED", "CANCELLED") >= 2 && <StatusBadge status="CANCELLED" label="Often cancels or returns" />}
        </>}
      />
      <div className="flex gap-3 text-sm">
        <a className="underline" href={`tel:${phone}`}>{phone}</a>
        <a className="underline" target="_blank" rel="noreferrer" href={`https://wa.me/88${phone}`}>WhatsApp</a>
        <Link className="underline" href={`/admin/fraud-checker?phone=${phone}`}>Fraud check</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[["Orders", orders.length], ["Delivered", delivered], ["Returned", count("RETURNED")], ["Cancelled", count("CANCELLED")], ["Spent", `৳${spent.toLocaleString("en-BD")}`]].map(([label, value]) => (
          <div key={label} className={box}><p className="text-muted-foreground">{label}</p><p className="text-xl font-bold">{value}</p></div>
        ))}
      </div>
      {(names.length > 1 || addresses.length > 0) && (
        <div className={box}>
          {names.length > 1 && <p><b>Also ordered as:</b> {names.slice(1).join(", ")}</p>}
          {addresses.map((a) => <p key={a}>{a}</p>)}
        </div>
      )}
      <CustomerNote phone={phone} initial={note?.value || ""} />
      <div className={`${box} divide-y divide-border`}>
        {!orders.length && <p className="text-muted-foreground">No orders from this number.</p>}
        {orders.map((o) => (
          <div key={o.id} className="py-2">
            <p><Link className="font-semibold underline" href={`/admin/orders/${o.id}`}>{o.orderNumber}</Link> · {statusLabel(o.status)} · ৳{Number(o.total).toLocaleString("en-BD")} · {o.createdAt.toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" })}{o.orderType === "EXCHANGE" && " · exchange"}</p>
            <p className="text-muted-foreground">{o.items.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
