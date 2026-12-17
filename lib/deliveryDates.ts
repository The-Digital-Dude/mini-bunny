import prisma from "@/lib/prisma"

const parse = (s: string, fallback: any) => { try { return JSON.parse(s) } catch { return fallback } }

/** Dates a customer may pick, from the district's delivery schedule (or the default one). */
export async function deliveryDates(district?: string) {
  const rows = await prisma.deliverySchedule.findMany()
  const rule = rows.find((r) => r.district && r.district.toLowerCase() === district?.toLowerCase()) ?? rows.find((r) => !r.district)
  if (!rule) return null
  const working: number[] = parse(rule.workingDays, [0, 1, 2, 3, 4, 5, 6])
  const blackout: string[] = parse(rule.blackoutDates, [])
  const now = new Date(Date.now() + 6 * 60 * 60 * 1000) // Dhaka
  const lead = rule.leadDays + (now.getUTCHours() >= rule.cutoffHour ? 1 : 0)
  const dates: string[] = []
  for (let i = lead; i < lead + 30 && dates.length < 10; i++) {
    const d = new Date(now)
    d.setUTCDate(d.getUTCDate() + i)
    const iso = d.toISOString().slice(0, 10)
    if (working.includes(d.getUTCDay()) && !blackout.includes(iso)) dates.push(iso)
  }
  return dates
}
