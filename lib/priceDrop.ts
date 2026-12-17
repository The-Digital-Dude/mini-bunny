import prisma from "@/lib/prisma"
import { sendMail } from "@/lib/email"
import { APP_URL } from "@/lib/appUrl"

const MIN_DROP_PERCENT = 3
const MAX_RECIPIENTS = 200

/**
 * Emails customers who wishlisted a product when its price drops.
 * Small drops are ignored, and a product is announced at most once per 24 hours.
 */
export async function notifyPriceDrop(productId: string, oldPrice: number, newPrice: number): Promise<number> {
  if (!(oldPrice > 0) || !(newPrice > 0) || newPrice >= oldPrice) return 0
  const dropPct = ((oldPrice - newPrice) / oldPrice) * 100
  if (dropPct < MIN_DROP_PERCENT) return 0

  const recent = await prisma.auditLog.findFirst({
    where: { action: "PRICE_DROP_NOTIFIED", entityId: productId, createdAt: { gte: new Date(Date.now() - 86400000) } },
    select: { id: true },
  })
  if (recent) return 0

  const product = await prisma.product.findUnique({ where: { id: productId }, select: { name: true, slug: true, isActive: true } })
  if (!product || !product.isActive) return 0

  const wishers = await prisma.wishlistItem.findMany({
    where: { productId, userId: { not: null } },
    include: { user: { select: { email: true, name: true } } },
    take: MAX_RECIPIENTS,
  })
  const recipients = wishers.map((w) => w.user).filter((u): u is { email: string; name: string | null } => !!u?.email)
  if (!recipients.length) return 0

  const url = `${APP_URL}/shop/${product.slug}`
  const money = (n: number) => `৳${Math.round(n).toLocaleString()}`
  let sent = 0
  for (const u of recipients) {
    try {
      await sendMail(
        u.email,
        `Price drop: ${product.name} is now ${money(newPrice)}`,
        `<div style="font-family:sans-serif;max-width:520px;margin:0 auto">
          <div style="background:#1F74B2;padding:24px 32px"><p style="color:#fff;font-weight:700;letter-spacing:.1em;margin:0">MINI BUNNY</p></div>
          <div style="padding:32px">
            <h2 style="margin:0 0 8px;font-size:20px">An item on your wishlist is cheaper</h2>
            <p style="color:#555;margin:0 0 8px"><strong>${product.name}</strong></p>
            <p style="margin:0 0 24px;font-size:18px"><span style="color:#999;text-decoration:line-through">${money(oldPrice)}</span> &nbsp;<strong style="color:#0D4478">${money(newPrice)}</strong> <span style="color:#2f7d4f">(${Math.round(dropPct)}% off)</span></p>
            <a href="${url}" style="display:inline-block;padding:14px 28px;background:#0D4478;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">View product</a>
            <p style="margin-top:24px;color:#aaa;font-size:12px">You received this because you saved this item to your wishlist.</p>
          </div></div>`
      )
      sent++
    } catch {
      // keep going; one bad address must not stop the rest
    }
  }

  if (sent > 0) {
    await prisma.auditLog.create({
      data: { action: "PRICE_DROP_NOTIFIED", entityType: "Product", entityId: productId, after: JSON.stringify({ oldPrice, newPrice, sent }) },
    }).catch(() => {})
  }
  return sent
}
