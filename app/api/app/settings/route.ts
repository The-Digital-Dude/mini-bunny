import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

// only what the app edits: passwords and service keys never leave the server
const KEYS = [
  "store_name", "store_tagline", "support_email", "support_phone", "social_facebook", "social_instagram", "social_tiktok",
  "enabled_payment_methods", "bkash_merchant_number", "nagad_merchant_number", "cod_deposit_enabled", "cod_deposit_amount",
  "shipping_charge", "free_shipping_above", "tax_enabled", "tax_rate", "tax_label", "admin_notification_email",
]

export async function GET() {
  const { error, session } = await requireAdmin()
  if (error) return error
  const [rows, zones, staff] = await Promise.all([
    prisma.setting.findMany({ where: { key: { in: KEYS } } }),
    prisma.shippingZone.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.user.findMany({ where: { role: { in: ["ADMIN", "STAFF"] } }, select: { id: true, name: true, email: true, role: true }, orderBy: { createdAt: "desc" } }),
  ])
  return NextResponse.json({
    settings: Object.fromEntries(rows.map((r) => [r.key, r.value])),
    zones: zones.map((z) => ({ id: z.id, name: z.name, districts: z.districts, charge: Number(z.charge), freeShippingAbove: z.freeShippingAbove ? Number(z.freeShippingAbove) : null, isActive: z.isActive, sortOrder: z.sortOrder })),
    staff,
    me: session!.user.id,
  })
}
