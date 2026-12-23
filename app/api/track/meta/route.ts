import { NextResponse, after } from "next/server"
import { sendMetaEvent } from "@/lib/metaConversionsApi"
import { checkRateLimit } from "@/lib/rateLimit"
import { auth } from "@/lib/auth"

const EVENTS = ["ViewContent", "AddToCart", "InitiateCheckout", "AddPaymentInfo"]

/** Server copy of a browser Pixel event. Purchase is not accepted here: checkout sends it itself. */
export async function POST(req: Request) {
  const done = new NextResponse(null, { status: 204 })
  const origin = req.headers.get("origin")
  if (!origin || new URL(origin).host !== req.headers.get("host")) return done
  const { eventName, eventId, url, params } = await req.json().catch(() => ({}))
  if (!EVENTS.includes(eventName) || typeof eventId !== "string" || eventId.length > 64) return done
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  if (!(await checkRateLimit(ip, "pixel")).allowed) return done

  const cookies = req.headers.get("cookie") || ""
  const cookie = (n: string) => cookies.match(new RegExp(`(?:^|; )${n}=([^;]+)`))?.[1] || null
  const session = await auth().catch(() => null)
  const value = Number(params?.value)
  after(() => sendMetaEvent({
    eventName,
    eventId,
    eventSourceUrl: String(url || "").slice(0, 500),
    email: session?.user?.email,
    externalId: session?.user?.id,
    clientIp: ip === "unknown" ? null : ip,
    userAgent: req.headers.get("user-agent"),
    fbp: cookie("_fbp"),
    fbc: cookie("_fbc"),
    customData: {
      currency: "BDT",
      ...(value >= 0 && value < 10_000_000 && { value }),
      content_type: "product_group",
      content_ids: Array.isArray(params?.content_ids) ? params.content_ids.slice(0, 50).map((id: unknown) => String(id).slice(0, 40)) : [],
    },
  }))
  return done
}
