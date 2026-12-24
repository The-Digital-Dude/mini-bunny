import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { refreshCarrybee } from "@/lib/refreshCarrybee"

export const maxDuration = 60

// The button calls this until nothing is left, 25 parcels at a time
export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const sent = String((await req.json().catch(() => ({}))).after || "")
  const started = sent && !isNaN(Date.parse(sent)) ? new Date(sent) : new Date()
  const result = await refreshCarrybee(25, started)
  return NextResponse.json({ ...result, after: result.checked === 25 ? started.toISOString() : null })
}
