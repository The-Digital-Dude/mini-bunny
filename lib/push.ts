import { createHash } from "crypto"
import webpush from "web-push"
import prisma from "@/lib/prisma"

// Phones that asked for notifications. One Setting row each, so no schema change.
const PREFIX = "push_sub:"
const MAX = 5000
// only the browser makers' push servers, so nobody can make us call an address of their choosing
const HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/

type Saved = { sub: { endpoint: string; keys: { p256dh: string; auth: string } }; orders: string[] }

/** The site's own signing keys, made the first time they are needed. */
export async function vapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  const read = () => prisma.setting.findUnique({ where: { key: "push_vapid" } })
  let row = await read()
  if (!row) {
    await prisma.setting.createMany({ data: [{ key: "push_vapid", value: JSON.stringify(webpush.generateVAPIDKeys()) }], skipDuplicates: true })
    row = await read()
  }
  return JSON.parse(row!.value)
}

const keyFor = (endpoint: string) => PREFIX + createHash("sha256").update(endpoint).digest("hex")

export async function saveSubscription(sub: any, orderId?: string) {
  const { endpoint, keys } = sub || {}
  let url: URL
  try { url = new URL(endpoint) } catch { return false }
  if (url.protocol !== "https:" || !HOSTS.test(url.hostname) || endpoint.length > 1000) return false
  if (typeof keys?.p256dh !== "string" || typeof keys?.auth !== "string" || keys.p256dh.length > 200 || keys.auth.length > 100) return false

  const key = keyFor(endpoint)
  const old = await prisma.setting.findUnique({ where: { key } })
  if (!old && (await prisma.setting.count({ where: { key: { startsWith: PREFIX } } })) >= MAX) return false
  const orders: string[] = old ? (JSON.parse(old.value) as Saved).orders : []
  if (orderId && !orders.includes(orderId) && (await prisma.order.count({ where: { id: orderId } }))) orders.push(orderId)
  const value = JSON.stringify({ sub: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }, orders: orders.slice(-10) })
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
  return true
}

export const subscriberCount = () => prisma.setting.count({ where: { key: { startsWith: PREFIX } } })

export async function sendPush(message: { title: string; body: string; url: string }, orderId?: string) {
  const rows = await prisma.setting.findMany({ where: { key: { startsWith: PREFIX }, ...(orderId ? { value: { contains: `"${orderId}"` } } : {}) } })
  if (!rows.length) return { sent: 0, failed: 0 }
  const keys = await vapidKeys()
  const options = { vapidDetails: { subject: "https://www.minibunnybd.com", ...keys }, TTL: 60 * 60 * 24, timeout: 10_000 }
  let sent = 0
  const gone: string[] = []
  for (let i = 0; i < rows.length; i += 50) {
    await Promise.all(rows.slice(i, i + 50).map(async (row) => {
      try {
        await webpush.sendNotification((JSON.parse(row.value) as Saved).sub, JSON.stringify(message), options)
        sent++
      } catch (e: any) {
        // the phone removed the app or withdrew permission
        if (e?.statusCode === 404 || e?.statusCode === 410) gone.push(row.key)
      }
    }))
  }
  if (gone.length) await prisma.setting.deleteMany({ where: { key: { in: gone } } })
  return { sent, failed: rows.length - sent }
}

const STATUS_TEXT: Record<string, string> = {
  CONFIRMED: "is confirmed",
  SHIPPED: "is on the way",
  DELIVERED: "has been delivered",
  CANCELLED: "was cancelled",
  RETURNED: "was returned",
}

export async function pushOrderStatus(orderId: string, status: string) {
  if (!STATUS_TEXT[status]) return
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { orderNumber: true } })
  if (order) await sendPush({ title: "Mini Bunny", body: `Your order ${order.orderNumber} ${STATUS_TEXT[status]}.`, url: `/order/${orderId}` }, orderId)
}
