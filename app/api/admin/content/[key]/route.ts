import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { SECTIONS, clean } from "@/lib/siteContent"

export async function PUT(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  const { key } = await params
  if (!Object.hasOwn(SECTIONS, key)) return NextResponse.json({ error: "Unknown section" }, { status: 404 })
  const value = JSON.stringify(clean(SECTIONS[key].fields, await req.json()))
  await prisma.setting.upsert({ where: { key: `content_${key}` }, update: { value }, create: { key: `content_${key}`, value } })
  revalidatePath("/", "layout")
  return NextResponse.json({ ok: true })
}
