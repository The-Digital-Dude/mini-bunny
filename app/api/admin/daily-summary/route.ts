import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { sendDailySummary } from "@/lib/dailySummary"

// "Send now" from the admin screen: emails yesterday's summary to the notification address.
export async function POST() {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const r = await sendDailySummary()
    if (!r.sent) return NextResponse.json({ error: "No admin notification email is set (Settings → General)" }, { status: 400 })
    return NextResponse.json({ ok: true, to: r.to, date: r.summary.label, orders: r.summary.orders })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to send" }, { status: 500 })
  }
}
