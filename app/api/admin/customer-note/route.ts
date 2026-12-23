import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

export async function PUT(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const { phone, note } = await req.json().catch(() => ({}))
  if (!/^01\d{9}$/.test(phone || "")) return NextResponse.json({ error: "Bad phone number" }, { status: 400 })
  const key = `customer_note:${phone}`
  const value = String(note || "").trim().slice(0, 2000)
  if (value) await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
  else await prisma.setting.deleteMany({ where: { key } })
  return NextResponse.json({ ok: true })
}
