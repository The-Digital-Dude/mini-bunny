import { NextRequest, NextResponse } from "next/server"
import { refreshCarrybee } from "@/lib/refreshCarrybee"

export const maxDuration = 60

// Called hourly by Supabase Cron (supabase/cron.sql)
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { checked, changed, failed } = await refreshCarrybee(150)
  return NextResponse.json({ checked, changed: changed.length, failed: failed.length })
}
