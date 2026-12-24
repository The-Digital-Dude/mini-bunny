import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { withStoreRevalidate } from "@/lib/revalidateStore"
import { LAYOUT_KEYS, parseLayout } from "@/lib/homeLayout"

const save = (key: string, value: string) => prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
const read = async (key: string) => (await prisma.setting.findUnique({ where: { key } }))?.value

/** Save the draft. Shoppers never see it. */
export async function PUT(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const text = await req.text()
  if (text.length > 200_000) return NextResponse.json({ error: "The homepage is too large" }, { status: 413 })
  const layout = parseLayout(text)
  if (!layout) return NextResponse.json({ error: "Invalid data" }, { status: 400 })
  await save(LAYOUT_KEYS.draft, JSON.stringify(layout))
  return NextResponse.json({ ok: true })
}

async function POST_handler(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const { action } = await req.json().catch(() => ({}))
  if (action === "publish") {
    const draft = await read(LAYOUT_KEYS.draft)
    if (!parseLayout(draft)) return NextResponse.json({ error: "There is nothing to publish" }, { status: 400 })
    // "null" marks "there was no published page before", so undo can go back to the original
    await save(LAYOUT_KEYS.previous, (await read(LAYOUT_KEYS.live)) ?? "null")
    await save(LAYOUT_KEYS.live, draft!)
  } else if (action === "undo") {
    const previous = await read(LAYOUT_KEYS.previous)
    if (previous === undefined) return NextResponse.json({ error: "Nothing to undo" }, { status: 400 })
    if (parseLayout(previous)) await save(LAYOUT_KEYS.live, previous)
    else await prisma.setting.deleteMany({ where: { key: LAYOUT_KEYS.live } })
    await prisma.setting.deleteMany({ where: { key: { in: [LAYOUT_KEYS.previous, LAYOUT_KEYS.draft] } } })
  } else if (action === "discard") {
    await prisma.setting.deleteMany({ where: { key: LAYOUT_KEYS.draft } })
  } else {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 })
  }
  await logAudit({ action: `HOMEPAGE_${action.toUpperCase()}`, entityType: "Setting" })
  return NextResponse.json({ ok: true })
}

export const POST = withStoreRevalidate(POST_handler)
