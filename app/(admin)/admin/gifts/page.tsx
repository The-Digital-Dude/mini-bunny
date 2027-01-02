import { withLinePhotos } from "@/lib/variantImage"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import prisma from "@/lib/prisma"
import { Gift, Heart } from "lucide-react"
import GiftWrapSettings from "./GiftWrapSettings"

export const dynamic = "force-dynamic"

export default async function AdminGiftsPage() {
  const [giftOrders, settings] = await Promise.all([
    prisma.order.findMany({
      where: { giftWrap: true },
      include: { items: { include: { product: { include: { images: { orderBy: { sortOrder: "asc" } } } } } }, user: true },
      orderBy: { createdAt: "desc" },
      take: 2000,
    }).then((rows) => rows.map(withLinePhotos)).catch(() => []),
    prisma.setting.findMany({
      where: { key: { in: ["gift_wrap_enabled", "gift_wrap_charge"] } },
    }).catch(() => []),
  ])

  const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]))
  const giftWrapEnabled = settingsMap.gift_wrap_enabled === "true"
  const giftWrapCharge = Number(settingsMap.gift_wrap_charge || 50)

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      <PageHeader
        title="Gift orders"
        description="Orders to pack as gifts, with the card message."
        badge={<span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-primary">{giftOrders.length} orders</span>}
      />

      <GiftWrapSettings enabled={giftWrapEnabled} charge={giftWrapCharge} />

      {/* Gift Orders List */}
      <div className="space-y-4">
        <h2 className="text-lg font-heading font-bold text-primary flex items-center gap-2">
          Orders to gift wrap ({giftOrders.length})
        </h2>

        {giftOrders.length === 0 ? (
          <div className="p-12 text-center bg-card rounded-2xl border border-border space-y-3">
            <Gift className="w-12 h-12 mx-auto text-muted-foreground" />
            <p className="text-sm font-bold text-muted-foreground">No active gift wrapped orders</p>
            <p className="text-xs text-muted-foreground">Orders marked with gift wrap at checkout will appear here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {giftOrders.map((order: any) => (
              <div
                key={order.id}
                className="bg-card rounded-2xl border border-border p-6 shadow-sm space-y-6 hover:border-primary transition-colors"
              >
                {/* Order Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-primary">
                        #{order.orderNumber}
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-pink-50 text-bunny-navy">
                        Gift Wrapped (৳{Number(order.giftWrapCharge || giftWrapCharge)})
                      </span>
                      <StatusBadge status={order.status} size="sm" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Ordered on {new Date(order.createdAt).toLocaleDateString("en-BD", { month: "short", day: "numeric", timeZone: "Asia/Dhaka", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <a
                      href={`/admin/orders/${order.id}`}
                      className="text-xs font-bold text-bunny-blue hover:underline"
                    >
                      Open order
                    </a>
                  </div>
                </div>

                {/* Recipient & Handwritten Card Box */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Recipient info */}
                  <div className="space-y-2 p-4 bg-muted rounded-2xl border border-border text-xs">
                    <span className="font-bold text-foreground uppercase tracking-wider text-[11px] block">
                      Recipient / Delivery Details
                    </span>
                    <p className="font-bold text-sm text-primary">{order.shippingName}</p>
                    <p className="text-muted-foreground">📞 {order.shippingPhone}</p>
                    <p className="text-muted-foreground">
                      📍 {order.shippingAddress}, {order.shippingArea}, {order.shippingDistrict}
                    </p>
                    {order.user && (
                      <p className="text-muted-foreground pt-1 border-t border-border">
                        Placed by: {order.user.name} ({order.user.email})
                      </p>
                    )}
                  </div>

                  {/* Handwritten Message Card */}
                  <div className="space-y-2 p-4 bg-secondary rounded-2xl border border-border text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-primary uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-bunny-navy fill-pink-300" /> Handwritten Card Message
                      </span>
                    </div>
                    {order.giftMessage ? (
                      <div className="p-3 bg-card rounded-xl border border-border italic text-sm text-foreground leading-relaxed shadow-sm">
                        "{order.giftMessage}"
                      </div>
                    ) : (
                      <p className="text-muted-foreground italic">No custom message requested (Standard Mini Bunny Greeting Card).</p>
                    )}
                  </div>
                </div>

                {/* Items in Gift Box */}
                <div className="space-y-2">
                  <span className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                    Items to pack:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {order.items.map((item: any) => (
                      <div key={item.id} className="p-3 bg-card border border-border rounded-xl flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-muted shrink-0 overflow-hidden">
                          {item.product?.images?.[0]?.url ? (
                            <img src={item.product.images[0].url} alt={item.productName} className="w-full h-full object-cover" />
                          ) : (
                            <Gift className="w-5 h-5 m-2.5 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs truncate text-primary">{item.productName}</p>
                          <p className="text-[11px] text-muted-foreground">Size: {item.size} · Qty: {item.quantity}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}
