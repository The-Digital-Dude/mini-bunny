import { NextResponse } from "next/server"
import { sendDailySummary } from "@/lib/dailySummary"

// Supabase Cron: GET /api/cron/daily-summary (schedule in supabase/cron.sql). Emails yesterday's numbers to the admin.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  try {
    const r = await sendDailySummary()
    return NextResponse.json({ sent: r.sent, date: r.summary.label, orders: r.summary.orders })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed" }, { status: 500 })
  }
}
