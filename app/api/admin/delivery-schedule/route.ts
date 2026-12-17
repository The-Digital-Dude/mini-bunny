import { withStoreRevalidate } from "@/lib/revalidateStore"
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"

export async function GET() {
  const schedules = await prisma.deliverySchedule.findMany({ orderBy: { district: "asc" } })
  return NextResponse.json(schedules)
}

async function PUT_handler(req: Request) {
  const session = await requireAdmin()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const data = await req.json()
  const district = data.district || null
  // a NULL district cannot be used in an upsert, so look the row up first
  const fields = {
    leadDays: Number(data.leadDays ?? 2),
    cutoffHour: Number(data.cutoffHour ?? 14),
    blackoutDates: JSON.stringify(data.blackoutDates || []),
    workingDays: JSON.stringify(data.workingDays || [1, 2, 3, 4, 5, 6]),
  }
  const existing = await prisma.deliverySchedule.findFirst({ where: { district } })
  const schedule = existing
    ? await prisma.deliverySchedule.update({ where: { id: existing.id }, data: fields })
    : await prisma.deliverySchedule.create({ data: { district, ...fields } })
  return NextResponse.json(schedule)
}

export const PUT = withStoreRevalidate(PUT_handler)
