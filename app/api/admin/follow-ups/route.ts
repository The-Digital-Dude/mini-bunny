import { NextResponse } from "next/server"
import { randomBytes } from "crypto"
import prisma from "@/lib/prisma"
import { requireAdmin, requireOrderStaff } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { fill, parseWinback, phoneKey } from "@/lib/buyers"
import { winbackSettings, contacted, recent } from "@/lib/followUps"
import { buildWaLink } from "@/lib/whatsapp"
import { guestBalances, pointsToCoupon } from "@/lib/points"

const save = (key: string, value: string) => prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })

/** Record a message and give back the WhatsApp link to send it by hand. Also saves the wording. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  // staff may send the review reminder from an order; coupons and wording stay with the admin
  const { error } = await (body.kind === "review" && body.action !== "settings" ? requireOrderStaff() : requireAdmin())
  if (error) return error

  if (body.action === "settings") {
    await save("winback", JSON.stringify(parseWinback(JSON.stringify(body.settings))))
    return NextResponse.json({ ok: true })
  }

  const kind = String(body.kind)
  const phone = phoneKey(String(body.phone || ""))
  const name = String(body.name || "").slice(0, 80)
  if (!/^(winback|new|repeat|vip|review|cart|points|coupon|birthday|age)$/.test(kind) || !/^01\d{9}$/.test(phone)) return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  const key = `followup:${kind}:${phone}`

  if (body.action === "done") {
    await save(key, JSON.stringify({ at: new Date().toISOString() }))
    return NextResponse.json({ ok: true })
  }

  const settings = await winbackSettings()
  let code: string | undefined
  let text = ""
  if (kind === "winback") {
    const valid = Math.max(1, Number(settings.valid) || 14)
    const value = Math.max(0, Number(settings.discount) || 0)
    const type = settings.type === "FLAT" ? "FLAT" : "PERCENTAGE"
    // sending again inside the coupon's life reuses the same code
    const before = (await contacted(kind)).get(phone)
    code = before?.code && recent(before.at, valid) ? before.code : undefined
    if (!code && value > 0 && (type === "FLAT" || value <= 90)) {
      code = `BACK${randomBytes(4).toString("hex").toUpperCase()}`
      await prisma.coupon.create({ data: { code, type, value, maxUses: 1, expiresAt: new Date(Date.now() + valid * 86_400_000) } })
      await logAudit({ action: "coupon.winback", entityType: "Coupon", entityId: code })
    }
    if (!code) return NextResponse.json({ error: "Set a discount above 0 (90% at most) first" }, { status: 400 })
    text = fill(settings.winback, { name, code, valid: String(valid), discount: type === "FLAT" ? `৳${value}` : `${value}%` })
  } else if (kind === "points") {
    const b = (await guestBalances()).find((x) => x.phone === phone)
    if (!b) return NextResponse.json({ error: "No points for this number" }, { status: 400 })
    text = fill(settings.points, { name, points: String(b.points), value: String(b.value) })
  } else if (kind === "coupon") {
    const made = await pointsToCoupon(phone).catch(() => null)
    if (!made) return NextResponse.json({ error: "Not enough points" }, { status: 400 })
    code = made.code
    await logAudit({ action: "coupon.points", entityType: "Coupon", entityId: code })
    text = fill(settings.coupon, { name, value: String(made.value), code })
  } else if (kind === "birthday" || kind === "age") {
    const [baby = "", age = "", band = ""] = String(body.link || "").split("|")
    text = fill(settings[kind], { name, baby: baby.slice(0, 40), age: age.slice(0, 20), link: `https://www.minibunnybd.com/shop-by-age?age=${encodeURIComponent(band)}` })
  } else if (kind === "review") {
    text = fill(settings.review, { name, link: String(body.link || "https://www.minibunnybd.com/account").slice(0, 300) })
  } else if (kind !== "cart") {
    text = fill(settings[kind as "new" | "repeat" | "vip"], { name })
  }
  await save(key, JSON.stringify({ at: new Date().toISOString(), code }))
  return NextResponse.json({ url: buildWaLink(phone, text), code })
}
