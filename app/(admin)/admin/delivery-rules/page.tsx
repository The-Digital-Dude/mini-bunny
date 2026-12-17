import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import RulesClient from "./RulesClient"

export const dynamic = "force-dynamic"

export default async function DeliveryRulesPage() {
  if (!(await requireAdmin())) redirect("/login")
  const [zones, rates, schedules] = await Promise.all([
    prisma.shippingZone.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.shippingRate.findMany({ orderBy: { rate: "asc" } }),
    prisma.deliverySchedule.findMany({ orderBy: { district: "asc" } }),
  ])
  return <RulesClient zones={JSON.parse(JSON.stringify(zones))} rates={JSON.parse(JSON.stringify(rates))} schedules={JSON.parse(JSON.stringify(schedules))} />
}
