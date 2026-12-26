import { NextResponse, after } from "next/server"
import prisma from "@/lib/prisma"
import { advanceFor, offersOf, refFor } from "@/lib/landing"
import { getLanding, landingProduct } from "@/lib/landingServer"
import { DISTRICTS_BY_DIVISION } from "@/lib/bangladeshAddress"
import { resolveShippingCharge } from "@/lib/shippingZone"
import { takeStock } from "@/lib/stock"
import { nextOrderNumber } from "@/lib/orderNumber"
import { checkRateLimit } from "@/lib/rateLimit"
import { syncAlerts } from "@/lib/adminNotifications"
import { logAudit } from "@/lib/auditLog"
import { sendAdminNewOrder } from "@/lib/email"
import { sendMetaEvent } from "@/lib/metaConversionsApi"

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status })
const PHONE = /^01[3-9]\d{8}$/

/** Everything a landing page sends: a visit, a half filled form, or an order. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const page = body && (await getLanding(String(body.slug)))
  if (!page || page.published !== "Live") return bad("This page is not live", 404)
  const slug = String(body.slug)
  const sid = String(body.sessionId || "").replace(/[^\w-]/g, "").slice(0, 60)

  if (body.action === "view") {
    await prisma.funnelEvent.create({ data: { event: "lp_view", sessionId: sid, metadata: slug } })
    return NextResponse.json({ ok: true })
  }

  const phone = String(body.phone || "")
  const name = String(body.name || "").trim().slice(0, 120)
  const product = await landingProduct(page.productId)
  if (!product) return bad("This product is not available")
  const offers = offersOf(page)
  const offer = offers.length ? offers[Number(body.offer)] : { qty: 1, price: 0, freeDelivery: false }
  if (!offer) return bad("Choose an offer")
  const picks = (Array.isArray(body.variants) ? body.variants : []).slice(0, offer.qty).map((id: unknown) => product.variants.find((v) => v.id === id))
  if (picks.length !== offer.qty || picks.some((v: unknown) => !v)) return bad("Choose a size for each piece")
  const main = picks as (typeof product.variants)[number][]
  const mainTotal = offers.length ? offer.price : main[0].price
  const unit = Math.round((mainTotal / offer.qty) * 100) / 100
  const lines = main.map((v) => ({ productId: product.id, variantId: v.id, name: product.name, size: v.size, color: v.color, price: unit, quantity: 1 }))

  let bumpTotal = 0
  if (body.bump && page.bumpId && Number(page.bumpPrice) > 0) {
    const extra = await landingProduct(page.bumpId)
    const v = extra?.variants.find((x) => x.stock > 0)
    if (extra && v) {
      bumpTotal = Number(page.bumpPrice)
      lines.push({ productId: extra.id, variantId: v.id, name: extra.name, size: v.size, color: v.color, price: bumpTotal, quantity: 1 })
    }
  }
  const subtotal = mainTotal + bumpTotal
  if (!PHONE.test(phone)) return bad("Enter a valid 11 digit number")

  if (body.action === "lead") {
    // the usual unfinished-cart reminders and WhatsApp button then work for this shopper too
    const items = JSON.stringify(lines.map((l) => ({ ...l, id: l.variantId, slug: product.slug, image: product.images[0] ?? "" })))
    const sessionId = `lp-${slug}-${sid}`
    await prisma.abandonedCart.upsert({
      where: { sessionId },
      create: { sessionId, phone, name: name || null, items, subtotal },
      update: { phone, name: name || undefined, items, subtotal, isRecovered: false },
    })
    return NextResponse.json({ ok: true })
  }
  if (body.action !== "order") return bad("Unknown request")

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  if (!(await checkRateLimit(ip, "checkout")).allowed) return bad("Too many tries. Wait a minute.", 429)

  const district = String(body.district || "")
  const division = Object.keys(DISTRICTS_BY_DIVISION).find((d) => DISTRICTS_BY_DIVISION[d].includes(district))
  const address = String(body.address || "").trim().slice(0, 500)
  if (!name || !division || address.length < 5) return bad("Enter your name, district and address")

  const shipping = offer.freeDelivery ? 0 : await resolveShippingCharge(district, subtotal, { qty: lines.length, grams: 0 })
  const total = subtotal + shipping
  const advance = advanceFor(page, shipping, total)
  const method = body.method === "NAGAD" ? "NAGAD" : "BKASH"
  const trx = String(body.trx || "").trim().slice(0, 40)
  if (advance > 0 && trx.length < 6) return bad("Send the advance and enter the transaction ID")

  // a second tap on the button must not make a second order
  const recent = await prisma.order.findFirst({ where: { shippingPhone: phone, channelRef: refFor(slug), createdAt: { gte: new Date(Date.now() - 2 * 60_000) } } })
  if (recent) return NextResponse.json({ orderId: recent.id, orderNumber: recent.orderNumber, total: Number(recent.total) })

  let order
  try {
    order = await prisma.$transaction(async (tx) => {
      for (const l of lines) if (!(await takeStock(tx, l.variantId, 1, "SALE"))) throw new Error("STOCK")
      return tx.order.create({
        data: {
          orderNumber: await nextOrderNumber(tx),
          isGuest: true, status: "PENDING", paymentMethod: "COD",
          paymentStatus: advance > 0 ? "PENDING_VERIFICATION" : "UNPAID",
          depositAmount: advance, subtotal, shippingCharge: shipping, total, channelRef: refFor(slug),
          note: advance > 0 ? `Advance ৳${advance} by ${method}, TrxID ${trx}. Check it before shipping.` : null,
          shippingName: name, shippingPhone: phone, shippingAddress: address, shippingArea: district, shippingDistrict: district, shippingDivision: division,
          items: { create: lines.map((l) => ({ productId: l.productId, productName: l.name, variantId: l.variantId, quantity: 1, price: l.price, size: l.size || "Default", color: l.color || "Default" })) },
          ...(advance > 0 ? { payment: { create: { method, status: "PENDING_VERIFICATION", amount: advance, transactionId: trx } } } : {}),
        },
      })
    })
  } catch (e: any) {
    if (e?.message === "STOCK") return bad("Sorry, that size has just sold out")
    console.error("Landing order failed", e)
    return bad("The order did not go through. Try again.", 500)
  }

  await logAudit({ action: "order.created", entityType: "Order", entityId: order.id, after: { orderNumber: order.orderNumber, total, landing: slug } })
  await prisma.abandonedCart.updateMany({ where: { phone, isRecovered: false }, data: { isRecovered: true, recoveredAt: new Date(), orderId: order.id } }).catch(() => {})

  const cookie = (n: string) => req.headers.get("cookie")?.match(new RegExp(`${n}=([^;]+)`))?.[1] || null
  after(async () => {
    await Promise.allSettled([
      syncAlerts(),
      sendAdminNewOrder({ orderNumber: order.orderNumber, customerName: name, customerEmail: "", customerPhone: phone, items: lines.map((l) => ({ productName: l.name, size: l.size, color: l.color, quantity: 1, price: l.price })), subtotal, shippingCharge: shipping, discount: 0, total, paymentMethod: "COD", shippingAddress: address, shippingArea: district, shippingDistrict: district, shippingDivision: division }),
      sendMetaEvent({ eventName: "Purchase", eventId: order.id, phone, name, city: district, state: division, eventSourceUrl: `${process.env.NEXT_PUBLIC_SITE_URL || "https://minibunnybd.com"}/l/${slug}`, clientIp: ip, userAgent: req.headers.get("user-agent"), fbp: cookie("_fbp"), fbc: cookie("_fbc"), externalId: phone, customData: { currency: "BDT", value: total, content_name: slug, content_type: "product_group", content_ids: lines.map((l) => l.productId) } }),
    ])
  })
  return NextResponse.json({ orderId: order.id, orderNumber: order.orderNumber, total })
}
