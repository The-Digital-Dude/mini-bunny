import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { LANDING_PREFIX, parseLanding, validSlug } from "@/lib/landing"

/** Create or save a page. `create` refuses to overwrite one that exists. */
export async function PUT(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const { slug, page, create } = await req.json().catch(() => ({}))
  const clean = parseLanding(page)
  if (!validSlug(String(slug)) || !clean) return NextResponse.json({ error: "Use small letters, numbers and dashes for the link" }, { status: 400 })
  const key = LANDING_PREFIX + slug
  const value = JSON.stringify(clean)
  if (value.length > 100_000) return NextResponse.json({ error: "The page is too large" }, { status: 413 })
  if (create && (await prisma.setting.findUnique({ where: { key } }))) return NextResponse.json({ error: "That link is already used" }, { status: 409 })
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
  await logAudit({ action: "LANDING_SAVE", entityType: "Setting", entityId: slug })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const slug = new URL(req.url).searchParams.get("slug") || ""
  if (!validSlug(slug)) return NextResponse.json({ error: "Unknown page" }, { status: 400 })
  await prisma.setting.deleteMany({ where: { key: LANDING_PREFIX + slug } })
  await logAudit({ action: "LANDING_DELETE", entityType: "Setting", entityId: slug })
  return NextResponse.json({ ok: true })
}
