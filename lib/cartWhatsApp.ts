import { buildWaLink } from "@/lib/whatsapp"
import { APP_URL } from "@/lib/appUrl"
import { fillReminder, itemSummary } from "@/lib/cartReminder"

/** A WhatsApp chat with the saved reminder already typed, including the link back to their cart. */
export function cartWhatsAppLink(
  template: string,
  cart: { phone: string; name: string | null; subtotal: unknown; sessionId: string; items: string },
) {
  let items: any[] = []
  try {
    items = JSON.parse(cart.items || "[]")
  } catch {}
  return buildWaLink(cart.phone, fillReminder(template, {
    name: cart.name || "there",
    items: itemSummary(items),
    total: Number(cart.subtotal).toLocaleString(),
    link: `${APP_URL}/checkout?recover=${cart.sessionId}`,
  }))
}
