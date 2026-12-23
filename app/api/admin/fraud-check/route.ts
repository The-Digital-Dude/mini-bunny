import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { getCustomerRisk } from "@/lib/customerRisk"
import { checkSteadfastFraud } from "@/lib/steadfast"

export const dynamic = "force-dynamic"

/** GET ?phone=01XXXXXXXXX : our own history plus Steadfast's record for the number. */
export async function GET(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const digits = (new URL(req.url).searchParams.get("phone") || "").replace(/\D/g, "").replace(/^880/, "0")
  if (!/^01[3-9]\d{8}$/.test(digits)) return NextResponse.json({ error: "Enter an 11-digit Bangladeshi mobile number" }, { status: 400 })
  const [own, orders, courier] = await Promise.all([
    getCustomerRisk(digits),
    prisma.order.findMany({ where: { shippingPhone: digits }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, orderNumber: true, status: true, total: true, createdAt: true } }),
    checkSteadfastFraud(digits),
  ])
  return NextResponse.json({ own, orders, courier })
}
