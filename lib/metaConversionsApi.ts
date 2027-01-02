import crypto from "crypto"
import { getIntegration } from "@/lib/integrations"
import prisma from "@/lib/prisma"

const API_VERSION = "v26.0"

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value.trim().toLowerCase()).digest("hex")
}

// Bangladeshi phone numbers are often entered without the country code —
// Meta requires E.164-ish digits (country code + number, no symbols) before hashing.
function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "")
  if (digits.startsWith("880")) return digits
  if (digits.startsWith("0")) return `880${digits.slice(1)}`
  return digits
}

type EventInput = {
  eventName: string
  eventId: string
  customData?: Record<string, unknown>
  actionSource?: "website" | "system_generated"
  eventSourceUrl?: string
  email?: string | null
  phone?: string | null
  name?: string | null
  city?: string | null
  state?: string | null
  externalId?: string | null
  clientIp?: string | null
  userAgent?: string | null
  fbp?: string | null
  fbc?: string | null
}

/**
 * Sends one server event to Meta's Conversions API. The same eventId as the
 * browser Pixel call lets Meta count the two once.
 * Never throws — tracking must not break checkout or order updates.
 */
export async function sendMetaEvent(input: EventInput): Promise<void> {
  // testing on a developer's computer must not count as real shop traffic
  if (process.env.NODE_ENV !== "production") return
  try {
    const accessToken = await getIntegration("meta_capi_access_token")
    const testCode = await getIntegration("meta_test_event_code")
    const pixel = await prisma.setting.findUnique({ where: { key: "meta_pixel_id" } })
    const datasetId = pixel?.value || process.env.NEXT_PUBLIC_META_PIXEL_ID
    if (!accessToken || !datasetId) return

    // Meta wants names and places lower-case without spaces, hashed
    const plain = (v: string) => v.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "")
    const userData: Record<string, unknown> = { country: [sha256("bd")] }
    if (input.email) userData.em = [sha256(input.email)]
    if (input.phone) userData.ph = [sha256(normalizePhone(input.phone))]
    if (input.name) {
      const words = input.name.trim().split(/\s+/)
      userData.fn = [sha256(plain(words[0]))]
      if (words.length > 1) userData.ln = [sha256(plain(words[words.length - 1]))]
    }
    if (input.state) userData.st = [sha256(plain(input.state))]
    if (input.city) userData.ct = [sha256(plain(input.city))]
    if (input.externalId) userData.external_id = [sha256(input.externalId)]
    if (input.clientIp) userData.client_ip_address = input.clientIp
    if (input.userAgent) userData.client_user_agent = input.userAgent
    if (input.fbp) userData.fbp = input.fbp
    if (input.fbc) userData.fbc = input.fbc

    const res = await fetch(`https://graph.facebook.com/${API_VERSION}/${datasetId}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: [{
          event_name: input.eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: input.eventId,
          action_source: input.actionSource || "website",
          event_source_url: input.eventSourceUrl,
          user_data: userData,
          custom_data: input.customData,
        }],
        // while set, events only show under Test Events and are not counted
        ...(testCode && { test_event_code: testCode }),
        access_token: accessToken,
      }),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) console.error("Meta Conversions API error", input.eventName, res.status, await res.text().catch(() => ""))
  } catch (err) {
    console.error("Meta Conversions API request failed", err)
  }
}

const matchKey = (orderId: string) => `meta_match:${orderId}`

/** Keeps the buyer's browser details so the later "delivered" event can still be matched to their ad click. */
export async function rememberMatch(orderId: string, match: Pick<EventInput, "clientIp" | "userAgent" | "fbp" | "fbc">) {
  const value = JSON.stringify(match)
  await prisma.setting.upsert({ where: { key: matchKey(orderId) }, update: { value }, create: { key: matchKey(orderId), value } }).catch(() => {})
}

/** A cash-on-delivery order that actually reached the customer: a better signal than the order placed. */
export async function sendDeliveredEvent(orderId: string) {
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: { include: { variant: { select: { productId: true } } } } } })
    if (!order || order.channel !== "WEBSITE") return
    const saved = await prisma.setting.findUnique({ where: { key: matchKey(orderId) } })
    await sendMetaEvent({
      ...(saved ? JSON.parse(saved.value) : {}),
      eventName: "OrderDelivered",
      eventId: `delivered_${order.id}`,
      actionSource: "system_generated",
      phone: order.shippingPhone,
      email: order.guestEmail,
      name: order.shippingName,
      city: order.shippingDistrict,
      state: order.shippingDivision,
      externalId: order.userId || order.guestEmail || order.shippingPhone,
      customData: { currency: "BDT", value: Number(order.total), content_type: "product_group", content_ids: order.items.map((i) => i.variant.productId), order_id: order.orderNumber },
    })
    // used once, then not kept
    await prisma.setting.deleteMany({ where: { key: matchKey(orderId) } })
  } catch (err) {
    console.error("Delivered event failed", err)
  }
}
