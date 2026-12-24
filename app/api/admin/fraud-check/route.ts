import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { getCustomerRisk, getCustomerRiskBatch } from "@/lib/customerRisk"
import { checkSteadfastFraud } from "@/lib/steadfast"
import { checkFraudNetwork, fraudQuota } from "@/lib/fraudChecker"

export const dynamic = "force-dynamic"
const key = (phone: string) => `fraud_check:${phone}`
const normal = (v: string) => v.replace(/\D/g, "").replace(/^880/, "0")

/**
 * ?phone=01XXXXXXXXX : full check (our history, Steadfast, multi-courier service).
 * ?orders=id,id      : which of these orders are high risk, from our history and saved checks. Calls nobody.
 * ?quota=1           : lookups left this month.
 */
export async function GET(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const query = new URL(req.url).searchParams
  if (query.get("quota")) return NextResponse.json(await fraudQuota())

  if (query.get("orders")) {
    const orders = await prisma.order.findMany({
      where: { id: { in: query.get("orders")!.split(",").slice(0, 100) } },
      select: { id: true, orderNumber: true, shippingPhone: true },
    })
    const [own, saved] = await Promise.all([
      getCustomerRiskBatch(orders.map((o) => o.shippingPhone)),
      prisma.setting.findMany({ where: { key: { in: orders.map((o) => key(normal(o.shippingPhone))) } } }),
    ])
    const checked = new Map(saved.map((s) => [s.key, s.value]))
    return NextResponse.json({
      high: orders
        .filter((o) => checked.get(key(normal(o.shippingPhone))) === "HIGH" || own.get(o.shippingPhone.trim())?.riskLevel === "HIGH")
        .map((o) => ({ id: o.id, orderNumber: o.orderNumber })),
    })
  }

  const phone = normal(query.get("phone") || "")
  if (!/^01[3-9]\d{8}$/.test(phone)) return NextResponse.json({ error: "Enter an 11-digit Bangladeshi mobile number" }, { status: 400 })
  const [own, orders, courier, network] = await Promise.all([
    getCustomerRisk(phone),
    prisma.order.findMany({ where: { shippingPhone: phone }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, orderNumber: true, status: true, total: true, createdAt: true } }),
    checkSteadfastFraud(phone),
    checkFraudNetwork(phone),
  ])

  // the worst answer wins; a source can raise the level but never lower it
  const n = network.report
  const high = own.riskLevel === "HIGH"
    || courier?.level?.toUpperCase() === "HIGH" || !!courier?.totalReports || !!courier?.doubtful
    || (!!n && (n.unresolvedReports > 0 || /high/i.test(n.status) || (n.total > 0 && n.score !== null && n.score < 50)))
  const medium = own.riskLevel === "MEDIUM" || courier?.level?.toUpperCase() === "MEDIUM"
    || (!!n && (/moderate/i.test(n.status) || (n.total > 0 && n.score !== null && n.score < 80)))
  const known = own.riskLevel !== "NEW" || !!courier || !!n?.total
  const level = high ? "HIGH" : medium ? "MEDIUM" : known ? "LOW" : "NEW"

  // remembered so the order page and courier booking can warn without another lookup
  if (courier || n) {
    await prisma.setting.upsert({ where: { key: key(phone) }, create: { key: key(phone), value: level }, update: { value: level } })
  }
  return NextResponse.json({ level, own, orders, courier, network: n, networkError: network.error })
}
