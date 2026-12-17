import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { takeStock } from "@/lib/stock"
import { resolveShippingCharge } from "@/lib/shippingZone"

// Supabase Cron daily (supabase/cron.sql): turns due subscriptions into cash-on-delivery orders.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const due = await prisma.subscription.findMany({
    where: { status: "ACTIVE", nextOrderAt: { lte: new Date() } },
    include: { plan: true },
    take: 100,
  })

  let created = 0
  const skipped: { id: string; reason: string }[] = []
  for (const sub of due) {
    try {
      const [variant, address] = await Promise.all([
        prisma.productVariant.findUnique({ where: { id: sub.variantId ?? "" }, include: { product: true } }),
        prisma.address.findFirst({
          where: sub.addressId ? { id: sub.addressId, userId: sub.userId } : { userId: sub.userId },
          orderBy: { isDefault: "desc" },
        }),
      ])
      if (!variant?.product.isActive || !address) { skipped.push({ id: sub.id, reason: "No product or address" }); continue }
      const price = Math.round(Number(variant.price ?? variant.product.price) * (1 - Number(sub.plan.discountPct) / 100))
      const subtotal = price * sub.quantity
      const shipping = await resolveShippingCharge(address.district, subtotal)

      await prisma.$transaction(async (tx) => {
        if (!(await takeStock(tx, variant.id, sub.quantity, "SALE"))) throw new Error("Out of stock")
        const count = await tx.order.count()
        const order = await tx.order.create({
          data: {
            orderNumber: `ORD-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`,
            userId: sub.userId, status: "PENDING", paymentStatus: "UNPAID", paymentMethod: "COD",
            subtotal, shippingCharge: shipping, total: subtotal + shipping, note: "Subscription order",
            shippingName: address.fullName, shippingPhone: address.phone, shippingAddress: address.address,
            shippingArea: address.area, shippingDistrict: address.district, shippingDivision: address.division,
            items: { create: [{ productId: variant.productId, variantId: variant.id, productName: variant.product.name, quantity: sub.quantity, price, size: variant.size, color: variant.color }] },
          },
        })
        await tx.subscription.update({
          where: { id: sub.id },
          data: { lastOrderId: order.id, nextOrderAt: new Date(Date.now() + sub.plan.intervalDays * 86400000) },
        })
      })
      created++
    } catch (e: any) {
      skipped.push({ id: sub.id, reason: e.message })
    }
  }
  return NextResponse.json({ due: due.length, created, skipped })
}
