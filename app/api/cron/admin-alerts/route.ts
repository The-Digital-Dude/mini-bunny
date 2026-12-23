import { NextResponse } from "next/server"
import { syncAlerts } from "@/lib/adminNotifications"

// Called by Supabase Cron (supabase/cron.sql) so alert emails go out while admin is closed
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  await syncAlerts()
  return NextResponse.json({ ok: true })
}
