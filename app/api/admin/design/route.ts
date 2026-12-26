import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { parseDesign } from "@/lib/design"

/** Publish the shop's look. Shoppers see it right away. */
export async function PUT(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const value = JSON.stringify(parseDesign(await req.json().catch(() => null)))
  await prisma.setting.upsert({ where: { key: "design" }, update: { value }, create: { key: "design", value } })
  await logAudit({ action: "DESIGN_PUBLISH", entityType: "Setting" })
  revalidatePath("/", "layout")
  return NextResponse.json({ ok: true })
}
