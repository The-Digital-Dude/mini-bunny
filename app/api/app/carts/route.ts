import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { cartReminderSettings } from "@/lib/cartReminder"
import { cartWhatsAppLink } from "@/lib/cartWhatsApp"

/** Carts left without ordering, newest first. */
export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  const [carts, waiting, settings] = await Promise.all([
    prisma.abandonedCart.findMany({ where: { isRecovered: false }, orderBy: { updatedAt: "desc" }, take: 100 }),
    prisma.abandonedCart.count({ where: { isRecovered: false } }),
    prisma.setting.findMany({ where: { key: { startsWith: "abandoned_" } } }),
  ])
  const text = cartReminderSettings(settings).abandoned_whatsapp_message
  return NextResponse.json({
    waiting,
    carts: carts.map((c) => {
      let items: any[] = []
      try { items = JSON.parse(c.items || "[]") } catch {}
      return {
        id: c.id, name: c.name, phone: c.phone, email: c.email, total: Number(c.subtotal), at: c.updatedAt,
        items: items.map((i) => [i.name, i.size && i.size !== "One Size" ? i.size : "", `x${i.quantity ?? 1}`].filter(Boolean).join(" ")),
        whatsapp: c.phone ? cartWhatsAppLink(text, { ...c, phone: c.phone }) : null,
      }
    }),
  })
}
