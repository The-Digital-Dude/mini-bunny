import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { dueReminders, reorderSettings } from "@/lib/reorderReminders"
import { sendReorderReminderEmail } from "@/lib/email"

// Called daily by Supabase Cron (supabase/cron.sql). Does nothing until emails are switched on in admin.
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { days, emailOn } = await reorderSettings()
  if (!emailOn) return NextResponse.json({ sent: 0, message: "Reminder emails are off" })

  const sentBefore = await prisma.setting.findMany({ where: { key: { startsWith: "reorder_email:" } }, select: { key: true } })
  const skip = new Set(sentBefore.map((r) => r.key.slice("reorder_email:".length)))

  let sent = 0
  for (const r of (await dueReminders(days)).filter((r) => r.email && !skip.has(r.orderId) && r.overdueBy >= -3).slice(0, 50)) {
    try {
      await sendReorderReminderEmail({ to: r.email!, customerName: r.name, items: r.items })
      await prisma.setting.create({ data: { key: `reorder_email:${r.orderId}`, value: new Date().toISOString() } })
      sent++
    } catch (e) {
      console.error(`[reorder-reminder] ${r.orderNumber}:`, e)
    }
  }
  return NextResponse.json({ sent })
}
