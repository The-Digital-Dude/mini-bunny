import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import prisma from "@/lib/prisma"
import { getAlertSettings, syncAlerts } from "@/lib/adminNotifications"
import { parseAlertSettings } from "@/lib/alertSettings"

export const dynamic = "force-dynamic"

async function isAdmin() {
  const session = await auth()
  return session?.user?.role === "ADMIN"
}
const denied = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 })

export async function GET(req: Request) {
  if (!(await isAdmin())) return denied()
  const q = new URL(req.url).searchParams
  try {
    // the history page only reads; the bell also collects what is new
    if (!q.get("history")) await syncAlerts()
    const settings = await getAlertSettings()

    if (q.get("history")) {
      const type = q.get("type")
      const rows = await prisma.adminNotification.findMany({
        where: { ...(type ? { type } : {}), ...(q.get("unread") ? { readAt: null } : {}) },
        orderBy: { createdAt: "desc" },
        take: 200,
      })
      return NextResponse.json({ rows, settings })
    }

    const active = { product: { isActive: true } }
    const [rows, unread, pendingOrders, lowStock, outOfStock, pendingReturns, pendingGiftCards, reviews, questions] = await Promise.all([
      prisma.adminNotification.findMany({ where: { readAt: null }, orderBy: { createdAt: "desc" }, take: 30 }),
      prisma.adminNotification.count({ where: { readAt: null } }),
      prisma.order.count({ where: { status: { in: ["PENDING", "CONFIRMED"] } } }),
      prisma.productVariant.count({ where: { stock: { gt: 0, lte: settings.lowStock }, ...active } }),
      prisma.productVariant.count({ where: { stock: 0, ...active } }),
      prisma.returnRequest.count({ where: { status: "PENDING" } }),
      prisma.giftCard.count({ where: { paymentStatus: "PENDING_VERIFICATION" } }),
      prisma.review.count({ where: { isApproved: false } }),
      prisma.reviewQA.count({ where: { answer: null } }),
    ])
    return NextResponse.json({
      badges: { pendingOrders, lowStock, outOfStock, stockAlerts: lowStock + outOfStock, pendingReturns, pendingGiftCards, inbox: reviews + questions, totalAlerts: unread },
      notifications: rows.map((n) => ({ ...n, time: n.createdAt })),
      sound: settings.sound,
    })
  } catch (error) {
    console.error("Admin notifications error:", error)
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 })
  }
}

/** Mark one alert, or all of them, as read. */
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return denied()
  const { id, all } = await req.json().catch(() => ({}))
  if (!all && typeof id !== "string") return NextResponse.json({ error: "Nothing to mark" }, { status: 400 })
  await prisma.adminNotification.updateMany({ where: { readAt: null, ...(all ? {} : { id }) }, data: { readAt: new Date() } })
  return NextResponse.json({ ok: true })
}

/** Save which alerts are wanted and their timings. */
export async function PUT(req: Request) {
  if (!(await isAdmin())) return denied()
  const value = JSON.stringify(parseAlertSettings(await req.text()))
  await prisma.setting.upsert({ where: { key: "alert_settings" }, update: { value }, create: { key: "alert_settings", value } })
  return NextResponse.json({ ok: true })
}
