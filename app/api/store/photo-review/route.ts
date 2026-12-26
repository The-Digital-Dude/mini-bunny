import { NextResponse, after } from "next/server"
import prisma from "@/lib/prisma"
import { checkRateLimit } from "@/lib/rateLimit"
import { createAdminClient } from "@/lib/supabase"
import { cdnUrl } from "@/lib/cdn"
import { syncAlerts } from "@/lib/adminNotifications"
import { REVIEW_PREFIX, type PhotoReview } from "@/lib/photoReviews"

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status })

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  if (!(await checkRateLimit(ip, "checkout")).allowed) return bad("Too many tries. Wait a minute.", 429)
  const form = await req.formData().catch(() => null)
  const orderId = String(form?.get("orderId") || "")
  const order = orderId ? await prisma.order.findUnique({ where: { id: orderId }, include: { items: { select: { productId: true } } } }) : null
  if (!form || !order || order.status !== "DELIVERED") return bad("This review link does not work", 404)
  const key = REVIEW_PREFIX + order.id
  if (await prisma.setting.findUnique({ where: { key } })) return bad("You have already sent a review. Thank you!", 409)
  const rating = Math.round(Number(form.get("rating")))
  if (!(rating >= 1 && rating <= 5)) return bad("Choose your stars")
  const text = String(form.get("text") || "").trim().slice(0, 600)

  let photo = ""
  const file = form.get("photo")
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) return bad("The photo must be under 5 MB")
    let data: Buffer
    try {
      // re-encoding proves it really is a picture and drops the camera's location data
      const sharp = (await import("sharp")).default
      data = await sharp(Buffer.from(await file.arrayBuffer())).rotate().resize({ width: 1000, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
    } catch {
      return bad("That file is not a picture we can read. Try a JPG or PNG.")
    }
    const filename = `reviews/order-${order.id}-${Date.now()}.webp`
    const storage = createAdminClient().storage.from("product-images")
    const { error } = await storage.upload(filename, data, { contentType: "image/webp", cacheControl: "31536000" })
    if (error) return bad("The photo did not upload. Try again.", 500)
    photo = cdnUrl(storage.getPublicUrl(filename).data.publicUrl)
  }

  const review: PhotoReview = { orderId: order.id, name: order.shippingName.split(" ")[0] || "Buyer", rating, text, photo, productIds: order.items.map((i) => i.productId), approved: false, at: new Date().toISOString() }
  await prisma.setting.create({ data: { key, value: JSON.stringify(review) } })
  after(() => syncAlerts())
  return NextResponse.json({ ok: true })
}
