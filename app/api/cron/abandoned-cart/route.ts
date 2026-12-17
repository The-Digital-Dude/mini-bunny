import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { sendAbandonedCartEmail } from "@/lib/email"
import { sendSms, smsConfigured } from "@/lib/sms"

// Called by Supabase Cron every hour (supabase/cron.sql): GET /api/cron/abandoned-cart
// Sends email 1 at 1h, email 2 at 24h (with optional coupon incentive)
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization")
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const setting = await prisma.setting.findUnique({ where: { key: "abandoned_cart_email_enabled" } })
  // the email switch only gates emails; SMS has its own switch below
  const emailOn = setting?.value === "true"

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.minibunny.com"
  const now = Date.now()
  // never email carts older than a week, so turning this on does not blast an old backlog
  const oldest = new Date(now - 7 * 24 * 60 * 60 * 1000)

  // ── Email 1: after 1 hour ────────────────────────────────────────────────
  const email1Cutoff = new Date(now - 60 * 60 * 1000)
  const email1Carts = !emailOn ? [] : await prisma.abandonedCart.findMany({
    where: {
      createdAt: { gte: oldest },
      email1SentAt: null,
      isRecovered: false,
      email: { not: null },
      updatedAt: { lte: email1Cutoff },
    },
    take: 100,
  })

  let sent1 = 0
  for (const cart of email1Carts) {
    try {
      const items = JSON.parse(cart.items || "[]") as any[]
      if (!items.length || !cart.email) continue
      const cartTotal = items.reduce((s: number, i: any) => s + i.price * i.quantity, 0)
      await sendAbandonedCartEmail({
        to: cart.email,
        customerName: cart.name || "there",
        cartItems: items,
        cartTotal,
        recoveryUrl: `${siteUrl}/checkout?recover=${cart.sessionId}`,
      })
      await prisma.abandonedCart.update({
        where: { id: cart.id },
        data: { email1SentAt: new Date(), emailSent: true, emailSentAt: new Date() },
      })
      sent1++
    } catch {}
  }

  // ── Email 2: after 24 hours (with discount coupon if available) ──────────
  const email2Cutoff = new Date(now - 24 * 60 * 60 * 1000)
  const email2Carts = !emailOn ? [] : await prisma.abandonedCart.findMany({
    where: {
      createdAt: { gte: oldest },
      email1SentAt: { not: null },
      email2SentAt: null,
      isRecovered: false,
      email: { not: null },
      updatedAt: { lte: email2Cutoff },
    },
    take: 100,
  })

  // Look for configured recovery coupon in settings or fallback to any active COMEBACK coupon
  const recoveryCodeSetting = await prisma.setting.findUnique({ where: { key: "abandoned_cart_coupon_code" } }).catch(() => null)
  const targetCode = recoveryCodeSetting?.value || "COMEBACK10"

  let recoveryCoupon = await prisma.coupon.findFirst({
    where: { code: targetCode, isActive: true },
  }).catch(() => null)

  if (!recoveryCoupon) {
    recoveryCoupon = await prisma.coupon.findFirst({
      where: { code: { startsWith: "COMEBACK" }, isActive: true },
    }).catch(() => null)
  }

  let sent2 = 0
  for (const cart of email2Carts) {
    try {
      const items = JSON.parse(cart.items || "[]") as any[]
      if (!items.length || !cart.email) continue
      const cartTotal = items.reduce((s: number, i: any) => s + i.price * i.quantity, 0)

      // Build recovery URL — include coupon code if available
      let recoveryUrl = `${siteUrl}/checkout?recover=${cart.sessionId}`
      if (recoveryCoupon) recoveryUrl += `&coupon=${recoveryCoupon.code}`

      // Reuse the same email template; add note about discount
      await sendAbandonedCartEmail({
        to: cart.email,
        customerName: cart.name || "there",
        cartItems: items,
        cartTotal,
        recoveryUrl,
        note: recoveryCoupon
          ? `Use code ${recoveryCoupon.code} for ${recoveryCoupon.type === "PERCENTAGE" ? `${recoveryCoupon.value}% off` : `৳${recoveryCoupon.value} off`} — today only!`
          : "Your items won't stay reserved for long.",
      })
      await prisma.abandonedCart.update({
        where: { id: cart.id },
        data: { email2SentAt: new Date() },
      })
      sent2++
    } catch {}
  }

  // ── SMS reminder: after 2 hours, for carts that left a phone number ────────
  // email3SentAt doubles as the "SMS reminder sent" marker (no email 3 exists), so no schema change is needed.
  let sentSms = 0
  let smsProcessed = 0
  if ((await smsConfigured()) && (await prisma.setting.findUnique({ where: { key: "abandoned_cart_sms_enabled" } }))?.value === "true") {
    const smsCarts = await prisma.abandonedCart.findMany({
      where: {
        email3SentAt: null,
        isRecovered: false,
        phone: { not: null },
        updatedAt: { lte: new Date(now - 2 * 60 * 60 * 1000), gte: new Date(now - 3 * 24 * 60 * 60 * 1000) },
      },
      take: 50,
    })
    smsProcessed = smsCarts.length
    for (const cart of smsCarts) {
      try {
        const items = JSON.parse(cart.items || "[]") as any[]
        if (!items.length || !cart.phone) continue
        const first = items[0]?.name ? String(items[0].name).slice(0, 40) : "your items"
        const more = items.length > 1 ? ` + ${items.length - 1} more` : ""
        const msg = `Mini Bunny: you left ${first}${more} in your cart. Complete your order: ${siteUrl}/checkout?recover=${cart.sessionId}`
        const ok = await sendSms(cart.phone, msg)
        // mark even on failure after one try so a bad number is not retried every hour
        await prisma.abandonedCart.update({ where: { id: cart.id }, data: { email3SentAt: new Date() } })
        if (ok) sentSms++
      } catch {}
    }
  }

  return NextResponse.json({ email1: { processed: email1Carts.length, sent: sent1 }, email2: { processed: email2Carts.length, sent: sent2 }, sms: { processed: smsProcessed, sent: sentSms } })
}
