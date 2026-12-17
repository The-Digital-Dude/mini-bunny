import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { INTEGRATION_FIELDS, SECRET_MASK } from "@/lib/integrationFields"
import { clearIntegrationCache, getIntegrationSource } from "@/lib/integrations"

export const dynamic = "force-dynamic"

// Secrets are never sent back to the browser: a saved secret comes back as a mask.
export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  const rows = await prisma.setting.findMany({ where: { key: { in: INTEGRATION_FIELDS.map((f) => f.key) } } })
  const saved = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  const fields = await Promise.all(
    INTEGRATION_FIELDS.map(async (f) => {
      const source = await getIntegrationSource(f.key)
      const value = f.secret ? (saved[f.key] ? SECRET_MASK : "") : saved[f.key] || ""
      return { key: f.key, value, source }
    })
  )
  return NextResponse.json({ fields })
}

export async function PATCH(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { values } = await req.json()
    if (!values || typeof values !== "object") return NextResponse.json({ error: "Invalid data" }, { status: 400 })

    const changed: string[] = []
    for (const f of INTEGRATION_FIELDS) {
      if (!(f.key in values)) continue
      const raw = String(values[f.key] ?? "").trim()
      if (f.secret && raw === SECRET_MASK) continue // unchanged
      if (raw === "") {
        await prisma.setting.deleteMany({ where: { key: f.key } }) // cleared → env fallback applies
      } else {
        await prisma.setting.upsert({ where: { key: f.key }, update: { value: raw }, create: { key: f.key, value: raw } })
      }
      changed.push(f.key)
    }
    clearIntegrationCache()
    if (changed.length) {
      // log which fields changed, never the values
      await logAudit({ action: "INTEGRATION_SETTINGS_UPDATED", entityType: "Setting", after: { fields: changed } })
    }
    return NextResponse.json({ ok: true, changed: changed.length })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to save" }, { status: 500 })
  }
}
