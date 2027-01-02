export const dynamic = "force-dynamic"

import { variantImage } from "@/lib/variantImage"
import PushButton from "@/components/store/PushButton"
import prisma from "@/lib/prisma"
import { serialize } from "@/lib/utils"
import { redirect } from "next/navigation"
import { Check, X, ShoppingBag, MapPin, CreditCard, Gift, Package, Truck, Home, Ban } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { getBalance } from "@/lib/loyalty"
import OrderMessages from "@/components/store/OrderMessages"
import PostPurchaseUpsell from "@/components/store/PostPurchaseUpsell"
import PurchaseTracker from "@/components/store/PurchaseTracker"
import CancelOrderButton from "@/components/store/CancelOrderButton"
import ReturnRequestButton from "@/components/store/ReturnRequestButton"

const STATUS_STEPS = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"] as const

const STATUS_META: Record<string, { label: string; icon: any }> = {
  PENDING: { label: "Order Placed", icon: ShoppingBag },
  CONFIRMED: { label: "Confirmed", icon: Check },
  PACKED: { label: "Packed", icon: Package },
  SHIPPED: { label: "Shipped", icon: Truck },
  DELIVERED: { label: "Delivered", icon: Home },
}

export default async function OrderConfirmationPage({ 
  params, 
  searchParams 
}: { 
  params: Promise<{ id: string }>
  searchParams: Promise<{ payment?: string }> 
}) {
  const { id } = await params
  const { payment } = await searchParams

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: {
            include: {
              images: { orderBy: { sortOrder: 'asc' } }
            }
          }
        }
      },
      payment: true,
      delivery: true,
      statusLogs: { orderBy: { createdAt: "asc" } },
    }
  })

  if (!order) {
    redirect("/shop")
  }
  
  const returnRequest = await prisma.returnRequest.findFirst({ where: { orderId: id }, orderBy: { createdAt: "desc" } })
  let pointsEarned = 0
  let currentBalance = 0
  if (order.userId) {
    const pointsEntry = await prisma.loyaltyPoint.findFirst({
      where: { orderId: id, type: "EARNED" }
    })
    pointsEarned = pointsEntry?.points || 0
    currentBalance = await getBalance(order.userId)
  }

  return (
    <div className="container mx-auto py-16 md:py-24 max-w-5xl">
      <div className="text-center mb-16">
        {payment === "failed" ? (
          <>
            <div className="w-24 h-24 mx-auto bg-bunny-error/10 text-bunny-error rounded-full flex items-center justify-center mb-6">
              <X className="w-12 h-12" />
            </div>
            <h1 className="text-4xl font-heading font-bold text-bunny-navy mb-4">Payment Failed</h1>
            <p className="text-bunny-text-muted max-w-md mx-auto mb-8">We couldn't process your payment. Please try again with a different payment method.</p>
            <Link href="/checkout" className="inline-flex px-8 py-4 bg-bunny-navy text-white font-bold uppercase tracking-widest rounded-full hover:bg-bunny-blue transition-colors">
              Retry Payment
            </Link>
          </>
        ) : (
          <>
            <div className="w-24 h-24 mx-auto bg-bunny-success/10 text-bunny-success rounded-full flex items-center justify-center mb-6 animate-bounce">
              <Check className="w-12 h-12" strokeWidth={3} />
            </div>
            <h1 className="text-4xl md:text-5xl font-heading font-bold text-bunny-navy mb-4">Order Confirmed</h1>
            <p className="text-bunny-text-muted max-w-md mx-auto mb-6">Thank you for shopping with Mini Bunny. Your order is being packed with love.</p>
            <div className="mb-4"><PushButton orderId={order.id} label="Notify me about this order" /></div>
            <div className="inline-flex items-center gap-2 bg-bunny-surface border border-bunny-border px-6 py-3 rounded-lg shadow-sm">
              <span className="text-xs uppercase tracking-widest text-bunny-text-muted font-bold">Order #</span>
              <span className="font-mono font-bold text-lg">{order.orderNumber}</span>
            </div>
          </>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-12">
        <div className="w-full lg:w-3/5 space-y-8">
          {/* Status Timeline */}
          {order.status === "CANCELLED" || order.status === "RETURNED" ? (
            <section className="bg-white border border-bunny-border rounded-2xl p-6 md:p-8">
              <div className="flex items-center gap-3 text-bunny-error">
                <Ban className="w-5 h-5" />
                <h2 className="text-lg font-heading font-bold">
                  Order {order.status === "CANCELLED" ? "Cancelled" : "Returned"}
                </h2>
              </div>
            </section>
          ) : (
            <section className="bg-white border border-bunny-border rounded-2xl p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                <h2 className="text-xl font-heading font-bold">Order Status</h2>
                {(order.status === "PENDING" || order.status === "CONFIRMED") && (
                  <CancelOrderButton
                    orderId={order.id}
                    orderNumber={order.orderNumber}
                    shippingPhone={order.shippingPhone}
                  />
                )}
              </div>
              <div className="flex items-start justify-between relative">
                <div className="absolute top-5 left-0 right-0 h-0.5 bg-bunny-border" />
                {STATUS_STEPS.map((step, idx) => {
                  const currentIdx = STATUS_STEPS.indexOf(order.status as any)
                  const isDone = currentIdx >= idx
                  const log = order.statusLogs.find((l) => l.status === step)
                  const Icon = STATUS_META[step].icon
                  return (
                    <div key={step} className="relative flex flex-col items-center gap-2 flex-1 z-10">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                          isDone ? "bg-bunny-blue border-bunny-blue text-[var(--c-navy,#0D4478)]" : "bg-white border-bunny-border text-bunny-text-muted"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <p className={`text-[11px] font-bold uppercase tracking-widest text-center ${isDone ? "text-bunny-navy" : "text-bunny-text-muted"}`}>
                        {STATUS_META[step].label}
                      </p>
                      {log && (
                        <p className="text-[11px] text-bunny-text-muted text-center">
                          {new Date(log.createdAt).toLocaleDateString("en-BD", { day: "numeric", month: "short" })}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {order.status === "DELIVERED" && (
            <section className="bg-white border border-bunny-border rounded-2xl p-6 md:p-8">
              {returnRequest ? (
                <p className="text-sm">Return request: <strong>{returnRequest.status.toLowerCase()}</strong></p>
              ) : (
                <ReturnRequestButton
                  orderId={order.id}
                  lines={order.items.map((i) => ({ id: i.id, productName: i.productName, size: i.size, color: i.color, quantity: i.quantity }))}
                />
              )}
            </section>
          )}

          {/* Order Summary */}
          <section className="bg-white border border-bunny-border rounded-2xl p-6 md:p-8">
            <h2 className="text-xl font-heading font-bold mb-6 flex items-center gap-3">
              <ShoppingBag className="w-5 h-5 text-bunny-blue" /> Items Ordered
            </h2>
            <div className="space-y-6 mb-8 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-4">
                  <div className="relative h-20 w-16 bg-bunny-muted shrink-0 rounded overflow-hidden">
                    <Image src={variantImage(item.product.images, item.size, item.color) || "/placeholder.jpg"} alt={item.productName} fill sizes="64px" className="object-cover" />
                  </div>
                  <div className="flex-1 text-sm flex flex-col justify-center">
                    <h4 className="font-medium line-clamp-1">{item.productName}</h4>
                    <p className="text-bunny-text-muted text-xs mt-0.5">{item.size} / {item.color}</p>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-xs text-bunny-text-muted">Qty: {item.quantity}</span>
                      <span className="font-mono font-bold">৳{(Number(item.price) * item.quantity).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-bunny-border pt-6 space-y-3 text-sm">
              <div className="flex justify-between text-bunny-text-muted">
                <span>Subtotal</span>
                <span className="font-mono">৳{Number(order.subtotal).toLocaleString()}</span>
              </div>
              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-bunny-success">
                  <span>Discount</span>
                  <span className="font-mono">- ৳{Number(order.discount).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-bunny-text-muted">
                <span>Shipping</span>
                <span className="font-mono">৳{Number(order.shippingCharge).toLocaleString()}</span>
              </div>
              <div className="flex justify-between pt-4 font-bold text-lg items-center">
                <span>Total Paid</span>
                <span className="font-mono text-2xl">৳{Number(order.total).toLocaleString()}</span>
              </div>
            </div>
          </section>
        </div>

        <div className="w-full lg:w-2/5 space-y-8">
          {/* Payment Info */}
          <section className="bg-white border border-bunny-border rounded-2xl p-6 md:p-8">
            <h2 className="text-lg font-heading font-bold mb-4 flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-bunny-blue" /> Payment
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between pb-3 border-b border-bunny-muted">
                <span className="text-bunny-text-muted">Method</span>
                <span className="font-bold">{order.paymentMethod === 'COD' ? 'Cash on Delivery' : order.paymentMethod}</span>
              </div>
              <div className="flex justify-between pb-3 border-b border-bunny-muted">
                <span className="text-bunny-text-muted">Status</span>
                <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-widest ${
                  order.paymentStatus === 'PAID' ? 'bg-bunny-success/10 text-bunny-success' : 'bg-orange-100 text-orange-800'
                }`}>
                  {order.paymentStatus}
                </span>
              </div>
              {order.payment?.transactionId && (
                <div className="flex justify-between">
                  <span className="text-bunny-text-muted">Transaction ID</span>
                  <span className="font-mono">{order.payment.transactionId}</span>
                </div>
              )}
              {order.depositPaid && (
                <div className="mt-3 p-3 bg-bunny-blue/10 rounded-lg text-xs space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>Advance paid (bKash)</span>
                    <span className="font-mono">৳{Number(order.depositAmount).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-bunny-text-muted">
                    <span>Due on delivery</span>
                    <span className="font-mono">৳{(Number(order.total) - Number(order.depositAmount)).toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Delivery Info */}
          <section className="bg-white border border-bunny-border rounded-2xl p-6 md:p-8">
            <h2 className="text-lg font-heading font-bold mb-4 flex items-center gap-3">
              <MapPin className="w-5 h-5 text-bunny-blue" /> Delivery
            </h2>
            <div className="text-sm space-y-1.5 text-bunny-text-muted bg-bunny-muted/30 p-4 rounded-lg">
              <p className="font-bold text-bunny-navy">{order.shippingName}</p>
              <p>{order.shippingPhone}</p>
              <p>{order.shippingAddress}</p>
              <p>{order.shippingArea}, {order.shippingDistrict}</p>
              <p>{order.shippingDivision}</p>
            </div>
            <div className="mt-4 p-4 border border-bunny-border text-sm rounded-lg flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-bunny-blue mt-1.5 shrink-0" />
              <div>
                <p className="font-bold">Estimated Delivery</p>
                <p className="text-bunny-text-muted">3-5 business days. You will receive tracking details via SMS.</p>
              </div>
            </div>
          </section>

          {/* Loyalty Points */}
          {order.userId && pointsEarned > 0 && (
            <section className="bg-bunny-navy text-white rounded-2xl p-6 md:p-8 relative overflow-hidden">
              <div className="absolute -right-4 -top-4 w-24 h-24 bg-bunny-blue/20 rounded-full blur-xl" />
              <h2 className="text-lg font-heading font-bold mb-2 flex items-center gap-3">
                <Gift className="w-5 h-5 text-bunny-blue" /> Mini Bunny Club
              </h2>
              <p className="text-gray-500 text-sm mb-4">
                You earned <span className="text-bunny-blue font-bold">{pointsEarned} points</span> from this order!
              </p>
              <div className="bg-white/10 rounded-lg p-3 inline-block">
                <p className="text-xs text-gray-500">Current Balance</p>
                <p className="font-mono font-bold text-lg">{currentBalance} points</p>
              </div>
            </section>
          )}
        </div>
      </div>
      
      {/* Order Messages */}
      {order.userId && (
        <div className="mt-12">
          <h2 className="text-lg font-heading font-bold mb-4">Messages</h2>
          <OrderMessages orderId={order.id} />
        </div>
      )}

      {payment !== "failed" && <PostPurchaseUpsell orderId={order.id} />}
      {/* only the visit right after ordering counts: re-opening the link later is not a new sale */}
      {payment !== "failed" && order.channel === "WEBSITE" && order.status !== "CANCELLED" && Date.now() - order.createdAt.getTime() < 3600_000 && (
        <PurchaseTracker order={serialize(order) as any} />
      )}

      <div className="mt-16 text-center border-t border-bunny-border pt-12 flex flex-wrap items-center justify-center gap-6 sm:gap-8">
        {(order.status === "PENDING" || order.status === "CONFIRMED") && (
          <CancelOrderButton
            orderId={order.id}
            orderNumber={order.orderNumber}
            shippingPhone={order.shippingPhone}
          />
        )}
        <Link href={`/order/${order.id}/invoice`} className="inline-block text-xs font-bold uppercase tracking-widest border-b border-bunny-navy pb-1 hover:text-bunny-blue hover:border-bunny-blue transition-colors">
          Download Invoice
        </Link>
        <Link href="/shop" className="inline-block text-xs font-bold uppercase tracking-widest border-b border-bunny-navy pb-1 hover:text-bunny-blue hover:border-bunny-blue transition-colors">
          Continue Shopping &rarr;
        </Link>
      </div>
    </div>
  )
}
