import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

/** What the marketing screens need beyond the existing lists. */
export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  const [subscribers, categories] = await Promise.all([
    prisma.marketingSubscriber.count({ where: { status: "subscribed" } }),
    prisma.category.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ])
  return NextResponse.json({ subscribers, categories })
}
