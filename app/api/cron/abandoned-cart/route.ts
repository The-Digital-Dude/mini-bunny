import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { sendAbandonedCartEmail } from "@/lib/email"
import { sendSms, smsConfigured } from "@/lib/sms"
import { cartReminderSettings, fillReminder, itemSummary } from "@/lib/cartReminder"

// Called by Supabase Cron every hour (supabase/cron.sql): GET /api/cron/abandoned-cart
// Sends two emails and one SMS; timing and wording come from Admin → Settings
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization")
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const setting = await prisma.setting.findUnique({ where: { key: "abandoned_cart_email_enabled" } })
  // the email switch only gates emails; SMS has its own switch below
  const emailOn = setting?.value === "true"

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://minibunnybd.com"
  const now = Date.now()
  // never email carts older than a week, so turning this on does not blast an old backlog
  const oldest = new Date(now - 7 * 24 * 60 * 60 * 1000)

  const text = cartReminderSettings(await prisma.setting.findMany({ where: { key: { startsWith: "abandoned_" } } }))
  const hours = (v: string, fallback: number) => (Number(v) > 0 ? Number(v) : fallback) * 60 * 60 * 1000
  const wait1 = hours(text.abandoned_email1_hours, 1)
  const wait2 = hours(text.abandoned_email2_hours, 24)

  // ── Email 1 ────────────────────────────────────────────────
  const email1Cutoff = new Date(now - wait1)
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
      const values = { name: cart.name || "there", items: itemSummary(items), total: cartTotal.toLocaleString() }
      await sendAbandonedCartEmail({
        subject: fillReminder(text.abandoned_email1_subject, values),
        note: fillReminder(text.abandoned_email1_note, values),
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

  // ── Email 2: later follow-up, with the discount coupon if there is one ──────────
  // counted from the first email, so the gap between the two stays as configured
  const email2Cutoff = new Date(now - Math.max(wait2 - wait1, 60 * 60 * 1000))
  const email2Carts = !emailOn ? [] : await prisma.abandonedCart.findMany({
    where: {
      createdAt: { gte: oldest },
      email1SentAt: { lte: email2Cutoff },
      email2SentAt: null,
      isRecovered: false,
      email: { not: null },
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

      const values = {
        name: cart.name || "there",
        items: itemSummary(items),
        total: cartTotal.toLocaleString(),
        coupon: recoveryCoupon?.code || "",
        discount: recoveryCoupon ? (recoveryCoupon.type === "PERCENTAGE" ? `${recoveryCoupon.value}% off` : `৳${recoveryCoupon.value} off`) : "",
      }
      // a note that promises a code is replaced when there is no active coupon
      const note = !recoveryCoupon && /\{(coupon|discount)\}/.test(text.abandoned_email2_note) ? text.abandoned_email1_note : text.abandoned_email2_note
      await sendAbandonedCartEmail({
        to: cart.email,
        customerName: cart.name || "there",
        cartItems: items,
        cartTotal,
        recoveryUrl,
        subject: fillReminder(text.abandoned_email2_subject, values),
        note: fillReminder(note, values),
      })
      await prisma.abandonedCart.update({
        where: { id: cart.id },
        data: { email2SentAt: new Date() },
      })
      sent2++
    } catch {}
  }

  // ── SMS reminder, for carts that left a phone number ────────
  // email3SentAt doubles as the "SMS reminder sent" marker (no email 3 exists), so no schema change is needed.
  let sentSms = 0
  let smsProcessed = 0
  if ((await smsConfigured()) && (await prisma.setting.findUnique({ where: { key: "abandoned_cart_sms_enabled" } }))?.value === "true") {
    const smsCarts = await prisma.abandonedCart.findMany({
      where: {
        email3SentAt: null,
        isRecovered: false,
        phone: { not: null },
        updatedAt: { lte: new Date(now - hours(text.abandoned_sms_hours, 2)), gte: new Date(now - 3 * 24 * 60 * 60 * 1000) },
      },
      take: 50,
    })
    smsProcessed = smsCarts.length
    for (const cart of smsCarts) {
      try {
        const items = JSON.parse(cart.items || "[]") as any[]
        if (!items.length || !cart.phone) continue
        const msg = fillReminder(text.abandoned_sms_message, {
          name: cart.name || "there",
          items: itemSummary(items),
          total: items.reduce((t: number, i: any) => t + i.price * i.quantity, 0).toLocaleString(),
          link: `${siteUrl}/checkout?recover=${cart.sessionId}`,
        })
        const ok = await sendSms(cart.phone, msg)
        // mark even on failure after one try so a bad number is not retried every hour
        await prisma.abandonedCart.update({ where: { id: cart.id }, data: { email3SentAt: new Date() } })
        if (ok) sentSms++
      } catch {}
    }
  }

  return NextResponse.json({ email1: { processed: email1Carts.length, sent: sent1 }, email2: { processed: email2Carts.length, sent: sent2 }, sms: { processed: smsProcessed, sent: sentSms } })
}
