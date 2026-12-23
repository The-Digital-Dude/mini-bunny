import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin, requireOrderStaff } from "@/lib/adminAuth"
import { parseMessages } from "@/lib/messageDefaults"
import { smsConfigured } from "@/lib/sms"

export const dynamic = "force-dynamic"
const KEY = "message_templates"

export async function GET() {
  const { error } = await requireOrderStaff()
  if (error) return error
  const row = await prisma.setting.findUnique({ where: { key: KEY } })
  return NextResponse.json({ ...parseMessages(row?.value), smsReady: await smsConfigured() })
}

export async function PUT(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const value = JSON.stringify(parseMessages(await req.text()))
  await prisma.setting.upsert({ where: { key: KEY }, update: { value }, create: { key: KEY, value } })
  return NextResponse.json({ ok: true })
}
