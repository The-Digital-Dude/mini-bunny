import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

const save = (key: string, value: string) => prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })

export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const body = await req.json().catch(() => ({}))

  if (typeof body.done === "string" && body.done) {
    await save(`reorder_done:${body.done}`, new Date().toISOString())
    return NextResponse.json({ ok: true })
  }
  if (body.days && typeof body.days === "object") {
    const days = Object.fromEntries(
      Object.entries(body.days).map(([k, v]) => [k, Math.round(Number(v))] as const).filter(([, v]) => v > 0 && v <= 365)
    )
    await Promise.all([save("reorder_days", JSON.stringify(days)), save("reorder_email_on", String(body.emailOn === true))])
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: "Nothing to save" }, { status: 400 })
}
