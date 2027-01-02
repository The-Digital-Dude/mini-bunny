import { NextResponse, after } from "next/server"
import prisma from "@/lib/prisma"
import { advanceFor, offersOf, refFor, type Landing } from "@/lib/landing"
import { getLanding, landingProduct, type LandingProduct } from "@/lib/landingServer"
import { DISTRICTS_BY_DIVISION } from "@/lib/bangladeshAddress"
import { resolveShippingCharge } from "@/lib/shippingZone"
import { takeStock } from "@/lib/stock"
import { nextOrderNumber } from "@/lib/orderNumber"
import { checkRateLimit } from "@/lib/rateLimit"
import { getCustomerRisk } from "@/lib/customerRisk"
import { syncAlerts } from "@/lib/adminNotifications"
import { logAudit } from "@/lib/auditLog"
import { sendAdminNewOrder } from "@/lib/email"
import { rememberMatch, sendMetaEvent } from "@/lib/metaConversionsApi"

const bad = (error: string, status = 400, more: object = {}) => NextResponse.json({ error, ...more }, { status })
const PHONE = /^01[3-9]\d{8}$/
type Line = { productId: string; variantId: string; name: string; size: string; color: string; price: number; image: string }
const line = (p: LandingProduct, v: LandingProduct["variants"][number], price: number): Line => ({ productId: p.id, variantId: v.id, name: p.name, size: v.size, color: v.color, price, image: v.image })

/** What the buyer has chosen, priced here from the page's settings. Never from the browser. */
async function basket(page: Landing, body: any) {
  const product = await landingProduct(page.productId)
  if (!product) return "This product is not available"
  const offers = offersOf(page)
  const offer = offers.length ? offers[Number(body.offer)] : { qty: 1, price: 0, freeDelivery: false }
  if (!offer) return "Choose an offer"
  const picks = (Array.isArray(body.variants) ? body.variants : []).slice(0, offer.qty).map((id: unknown) => product.variants.find((v) => v.id === id))
  if (picks.length !== offer.qty || picks.some((v: unknown) => !v)) return "Choose a size for each piece"
  const main = picks as LandingProduct["variants"]
  const mainTotal = offers.length ? offer.price : main[0].price
  const lines = main.map((v) => line(product, v, Math.round((mainTotal / offer.qty) * 100) / 100))
  let subtotal = mainTotal

  if (body.bump && page.bumpId && Number(page.bumpPrice) > 0) {
    const extra = await landingProduct(page.bumpId)
    const v = extra?.variants.find((x) => x.stock > 0)
    if (extra && v) {
      lines.push(line(extra, v, Number(page.bumpPrice)))
      subtotal += Number(page.bumpPrice)
    }
  }
  const asked: any[] = Array.isArray(body.extras) ? body.extras.slice(0, 8) : []
  for (const id of new Set(asked.map((x) => String(x?.productId)))) {
    const row = page.extras.find((x) => x?.productId === id)
    const extra = row && id !== page.productId ? await landingProduct(id) : null
    const v = extra?.variants.find((x) => x.id === asked.find((a) => a.productId === id)?.variantId)
    if (!extra || !v) continue
    const price = Number(row.price) || v.price
    lines.push(line(extra, v, price))
    subtotal += price
  }
  const freeOver = Number(page.freeOver) || 0
  const free = offer.freeDelivery || (freeOver > 0 && subtotal >= freeOver) || (body.exit === true && page.exit === "Free delivery")
  const exitOff = body.exit === true && page.exit === "Money off" ? Math.max(0, Number(page.exitAmount) || 0) : 0
  return { product, lines, subtotal, free, exitOff }
}

async function couponFor(page: Landing, code: string, subtotal: number) {
  if (page.coupons !== "Yes") return "Coupons are not used on this page"
  const c = await prisma.coupon.findUnique({ where: { code: code.trim().toUpperCase() }, include: { rule: true } })
  if (!c || !c.isActive) return "That coupon does not work"
  if (c.expiresAt && c.expiresAt < new Date()) return "This coupon has expired"
  if (c.maxUses && c.usedCount >= c.maxUses) return "This coupon has been used up"
  if (c.minOrderAmount && subtotal < Number(c.minOrderAmount)) return `This coupon needs an order of ৳${c.minOrderAmount}`
  if (c.rule && c.rule.ruleType !== "FREE_SHIPPING") return "This coupon cannot be used on this page"
  const freeShip = c.rule?.ruleType === "FREE_SHIPPING"
  const off = freeShip ? 0 : Math.min(subtotal, c.type === "PERCENTAGE" ? Math.round((subtotal * Number(c.value)) / 100) : Number(c.value))
  return { id: c.id, code: c.code, off, freeShip, maxUses: c.maxUses }
}

/** Everything a landing page sends: a visit, a half filled form, a coupon, an order, or the thank-you offer. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const page = body && (await getLanding(String(body.slug)))
  if (!page || page.published !== "Live") return bad("This page is not live", 404)
  const slug = String(body.slug)
  const sid = String(body.sessionId || "").replace(/[^\w-]/g, "").slice(0, 60)
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"

  if (body.action === "view") {
    await prisma.funnelEvent.create({ data: { event: "lp_view", sessionId: sid, metadata: slug } })
    return NextResponse.json({ ok: true })
  }
  const phone = String(body.phone || "")

  if (body.action === "upsell") {
    if (!(await checkRateLimit(ip, "checkout")).allowed) return bad("Too many tries. Wait a minute.", 429)
    const price = Number(page.upsellPrice)
    const extra = await landingProduct(page.upsellId)
    const v = extra?.variants.find((x) => x.stock > 0)
    if (!extra || !v || !(price > 0)) return bad("This offer has ended")
    try {
      const total = await prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({ where: { id: String(body.orderId) }, include: { items: true } })
        // only the buyer's own new order, from this page, once
        if (!order || order.shippingPhone !== phone || order.channelRef !== refFor(slug) || order.status !== "PENDING" || Date.now() - order.createdAt.getTime() > 15 * 60_000 || order.note?.includes("[thank-you offer]")) throw new Error("CLOSED")
        if (!(await takeStock(tx, v.id, 1, "SALE"))) throw new Error("CLOSED")
        const updated = await tx.order.update({
          where: { id: order.id },
          data: { subtotal: { increment: price }, total: { increment: price }, note: [order.note, "[thank-you offer]"].filter(Boolean).join(" "), items: { create: { productId: extra.id, productName: extra.name, variantId: v.id, quantity: 1, price, size: v.size || "Default", color: v.color || "Default" } } },
        })
        return Number(updated.total)
      }, { isolationLevel: "Serializable" })
      return NextResponse.json({ total })
    } catch {
      return bad("This offer has ended")
    }
  }

  const b = await basket(page, body)
  if (typeof b === "string") return bad(b)

  if (body.action === "coupon") {
    if (!(await checkRateLimit(ip, "checkout")).allowed) return bad("Too many tries. Wait a minute.", 429)
    const c = await couponFor(page, String(body.code || ""), b.subtotal)
    return typeof c === "string" ? bad(c) : NextResponse.json({ code: c.code, off: c.off, freeShip: c.freeShip })
  }

  const name = String(body.name || "").trim().slice(0, 120)
  if (!PHONE.test(phone)) return bad("Enter a valid 11 digit number")

  if (body.action === "lead") {
    // the usual unfinished-cart reminders and WhatsApp button then work for this shopper too
    const items = JSON.stringify(b.lines.map((l) => ({ ...l, quantity: 1, id: l.variantId, slug: b.product.slug, image: l.image || b.product.images[0] || "" })))
    const sessionId = `lp-${slug}-${sid}`
    await prisma.abandonedCart.upsert({
      where: { sessionId },
      create: { sessionId, phone, name: name || null, items, subtotal: b.subtotal },
      update: { phone, name: name || undefined, items, subtotal: b.subtotal, isRecovered: false },
    })
    return NextResponse.json({ ok: true })
  }
  if (body.action !== "order") return bad("Unknown request")

  if (!(await checkRateLimit(ip, "checkout")).allowed) return bad("Too many tries. Wait a minute.", 429)
  const district = String(body.district || "")
  const division = Object.keys(DISTRICTS_BY_DIVISION).find((d) => DISTRICTS_BY_DIVISION[d].includes(district))
  const address = String(body.address || "").trim().slice(0, 500)
  if (!name || !division || address.length < 5) return bad("Enter your name, district and address")

  // a second tap on the button must not make a second order
  const recent = await prisma.order.findFirst({ where: { shippingPhone: phone, channelRef: refFor(slug), createdAt: { gte: new Date(Date.now() - 24 * 3_600_000) } }, orderBy: { createdAt: "desc" } })
  if (recent && Date.now() - recent.createdAt.getTime() < 2 * 60_000) return NextResponse.json({ orderId: recent.id, orderNumber: recent.orderNumber, total: Number(recent.total) })
  if (recent && page.repeat === "Block") return bad("We already have an order from this number. We will call you.")

  const coupon = body.coupon ? await couponFor(page, String(body.coupon), b.subtotal) : null
  if (typeof coupon === "string") return bad(coupon)
  const discount = Math.min(b.subtotal, (coupon?.off ?? 0) + b.exitOff)
  const charge = await resolveShippingCharge(district, b.subtotal, { qty: b.lines.length, grams: 0 })
  const shipping = b.free || coupon?.freeShip ? 0 : charge
  const total = b.subtotal - discount + shipping
  let advance = advanceFor(page.advance, page.advanceAmount, shipping, total)

  if (page.guard === "Block" || page.guard === "Ask delivery charge first") {
    if ((await getCustomerRisk(phone)).riskLevel === "HIGH") {
      if (page.guard === "Block") return bad("We cannot take this order online. Please call us.")
      advance = Math.max(advance, Math.min(total, charge))
    }
  }
  const method = body.method === "NAGAD" ? "NAGAD" : "BKASH"
  const trx = String(body.trx || "").trim().slice(0, 40)
  if (advance > 0 && trx.length < 6) return bad("Send the advance and enter the transaction ID", 400, { needAdvance: advance })

  const time = String(body.time || "").slice(0, 80)
  const note = [
    String(body.note || "").trim().slice(0, 300),
    time && `Delivery time: ${time}`,
    advance > 0 && `Advance ৳${advance} by ${method}, TrxID ${trx}. Check it before shipping.`,
  ].filter(Boolean).join(" | ") || null

  let order
  try {
    order = await prisma.$transaction(async (tx) => {
      for (const l of b.lines) if (!(await takeStock(tx, l.variantId, 1, "SALE"))) throw new Error("STOCK")
      if (coupon) {
        const used = await tx.coupon.updateMany({ where: { id: coupon.id, ...(coupon.maxUses ? { usedCount: { lt: coupon.maxUses } } : {}) }, data: { usedCount: { increment: 1 } } })
        if (!used.count) throw new Error("COUPON")
      }
      return tx.order.create({
        data: {
          orderNumber: await nextOrderNumber(tx),
          isGuest: true, status: "PENDING", paymentMethod: "COD",
          paymentStatus: advance > 0 ? "PENDING_VERIFICATION" : "UNPAID",
          depositAmount: advance, subtotal: b.subtotal, discount, couponId: coupon?.id, shippingCharge: shipping, total, channelRef: refFor(slug), note,
          shippingName: name, shippingPhone: phone, shippingAddress: address, shippingArea: district, shippingDistrict: district, shippingDivision: division,
          items: { create: b.lines.map((l) => ({ productId: l.productId, productName: l.name, variantId: l.variantId, quantity: 1, price: l.price, size: l.size || "Default", color: l.color || "Default" })) },
          ...(advance > 0 ? { payment: { create: { method, status: "PENDING_VERIFICATION", amount: advance, transactionId: trx } } } : {}),
        },
      })
    })
  } catch (e: any) {
    if (e?.message === "STOCK") return bad("Sorry, that size has just sold out")
    if (e?.message === "COUPON") return bad("This coupon has been used up")
    console.error("Landing order failed", e)
    return bad("The order did not go through. Try again.", 500)
  }

  await logAudit({ action: "order.created", entityType: "Order", entityId: order.id, after: { orderNumber: order.orderNumber, total, landing: slug } })
  await prisma.abandonedCart.updateMany({ where: { phone, isRecovered: false }, data: { isRecovered: true, recoveredAt: new Date(), orderId: order.id } }).catch(() => {})

  const cookie = (n: string) => req.headers.get("cookie")?.match(new RegExp(`${n}=([^;]+)`))?.[1] || null
  after(async () => {
    await Promise.allSettled([
      syncAlerts(),
      sendAdminNewOrder({ orderNumber: order.orderNumber, customerName: name, customerEmail: "", customerPhone: phone, items: b.lines.map((l) => ({ productName: l.name, size: l.size, color: l.color, quantity: 1, price: l.price })), subtotal: b.subtotal, shippingCharge: shipping, discount, total, paymentMethod: "COD", shippingAddress: address, shippingArea: district, shippingDistrict: district, shippingDivision: division }),
      rememberMatch(order.id, { clientIp: ip, userAgent: req.headers.get("user-agent"), fbp: cookie("_fbp"), fbc: cookie("_fbc") }),
      sendMetaEvent({ eventName: "Purchase", eventId: order.id, phone, name, city: district, state: division, eventSourceUrl: `${process.env.NEXT_PUBLIC_SITE_URL || "https://minibunnybd.com"}/l/${slug}`, clientIp: ip, userAgent: req.headers.get("user-agent"), fbp: cookie("_fbp"), fbc: cookie("_fbc"), externalId: phone, customData: { currency: "BDT", value: total, content_name: slug, content_type: "product_group", content_ids: b.lines.map((l) => l.productId) } }),
    ])
  })
  return NextResponse.json({ orderId: order.id, orderNumber: order.orderNumber, total })
}
