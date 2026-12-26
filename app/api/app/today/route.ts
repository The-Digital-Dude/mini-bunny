import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireOrderStaff } from "@/lib/adminAuth"
import { getAlertSettings } from "@/lib/adminNotifications"
import { bdDate } from "@/lib/bdTime"
import { TO_BOOK, HELD } from "@/lib/appOrderViews"
import { dashboardCards } from "@/lib/dashboardCards"

/** What needs doing now. Money and stock are for admins only. */
export async function GET() {
  const { session, error } = await requireOrderStaff()
  if (error) return error
  const admin = (session.user as any).role === "ADMIN"
  const start = new Date(`${bdDate()}T00:00:00+06:00`)

  const [toConfirm, oldest, toBook, held, onRoad] = await Promise.all([
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.findFirst({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    prisma.order.count({ where: TO_BOOK }),
    prisma.order.count({ where: HELD }),
    prisma.order.count({ where: { status: "SHIPPED" } }),
  ])

  let extra = {}
  // the last seven days in Bangladesh, oldest first
  const week = Array.from({ length: 7 }, (_, i) => new Date(start.getTime() - (6 - i) * 86_400_000))
  if (admin) {
    const settings = await getAlertSettings()
    const [sales, lowStock, unread, recent, ...inbox] = await Promise.all([
      prisma.order.aggregate({ where: { createdAt: { gte: start }, status: { notIn: ["CANCELLED", "RETURNED"] } }, _sum: { total: true }, _count: true }),
      prisma.productVariant.count({ where: { stock: { lte: settings.lowStock }, product: { isActive: true } } }),
      prisma.adminNotification.count({ where: { readAt: null } }),
      prisma.order.findMany({ where: { createdAt: { gte: week[0] }, status: { notIn: ["CANCELLED", "RETURNED"] } }, select: { createdAt: true, total: true } }),
      prisma.contactMessage.count({ where: { isReplied: false } }),
      prisma.reviewQA.count({ where: { answer: null } }),
      prisma.review.count({ where: { isApproved: false } }),
      prisma.returnRequest.count({ where: { status: "PENDING" } }),
    ])
    // a slow or failing figure must not stop the rest of the screen
    const cards = await dashboardCards().catch((e) => { console.error("Dashboard cards:", e); return undefined })
    extra = { cards, sales: Number(sales._sum.total ?? 0), orders: sales._count, lowStock, unread,
      inbox: inbox.reduce((a, b) => a + b, 0),
      week: week.map((from) => ({
        date: from.toISOString(),
        total: recent.filter((o) => o.createdAt >= from && o.createdAt.getTime() < from.getTime() + 86_400_000).reduce((s, o) => s + Number(o.total), 0),
      })) }
  }

  return NextResponse.json({ toConfirm, oldest: oldest?.createdAt ?? null, toBook, held, onRoad, ...extra })
}
