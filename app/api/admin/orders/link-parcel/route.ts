import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { linkParcel, type LinkResult } from "@/lib/linkParcel"

export const maxDuration = 60

// { rows: [{ order, courier, code }] } links the listed parcels.
// { find: true, skip } looks up open unbooked orders in Steadfast by order number, 40 at a time.
export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const body = await req.json().catch(() => ({}))
  let rows: { order: string; courier: string; code?: string }[] = []
  let more: number | null = null

  if (body.find) {
    const skip = Math.max(0, Number(body.skip) || 0)
    const where = {
      status: { in: ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED"] as any },
      OR: [{ delivery: null }, { delivery: { consignmentId: null } }],
    }
    const found = await prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: 40, select: { orderNumber: true } })
    rows = found.map((o) => ({ order: o.orderNumber, courier: "STEADFAST" }))
    more = found.length === 40 ? skip : null
  } else if (Array.isArray(body.rows)) {
    rows = body.rows.slice(0, 40)
  }
  if (!rows.length && !body.find) return NextResponse.json({ error: "Nothing to link" }, { status: 400 })

  const results: LinkResult[] = []
  for (let i = 0; i < rows.length; i += 5) {
    results.push(...await Promise.all(rows.slice(i, i + 5).map((r) =>
      linkParcel(String(r.order || ""), r.courier === "CARRYBEE" ? "CARRYBEE" : "STEADFAST", String(r.code || "")))))
  }
  // linked orders drop out of the next search, so only the misses are skipped over
  const nextSkip = more === null ? null : more + results.filter((r) => !r.ok).length
  return NextResponse.json({ results, nextSkip })
}
