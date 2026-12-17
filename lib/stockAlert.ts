import prisma from "@/lib/prisma"
import { sendMail } from "@/lib/email"
import { APP_URL } from "@/lib/appUrl"

// Call this after a variant's stock goes from 0 → positive.
// Uses the store's normal mail gateway (Brevo / SMTP), not a separate service.
export async function notifyStockAlerts(variantId: string) {
  const alerts = await prisma.stockAlert.findMany({
    where: { variantId, notified: false },
    include: { variant: { include: { product: { select: { name: true, slug: true } } } } },
  })
  if (alerts.length === 0) return

  const variant = alerts[0].variant
  const product = variant.product
  const variantLabel = [variant.size, variant.color].filter(Boolean).join(" / ")
  const productUrl = `${APP_URL}/shop/${product.slug}`
  const title = `${product.name}${variantLabel ? ` — ${variantLabel}` : ""}`

  const results = await Promise.allSettled(
    alerts.map((alert) =>
      sendMail(
        alert.email,
        `Back in stock: ${title}`,
        `<div style="font-family:sans-serif;max-width:520px;margin:0 auto">
          <div style="background:#1F74B2;padding:24px 32px"><p style="color:#fff;font-weight:700;letter-spacing:.1em;margin:0">MINI BUNNY</p></div>
          <div style="padding:32px">
            <h2 style="margin:0 0 8px;font-size:20px">It's back! 🎉</h2>
            <p style="color:#555;margin:0 0 24px"><strong>${title}</strong> is back in stock. Grab it before it sells out again.</p>
            <a href="${productUrl}" style="display:inline-block;padding:14px 28px;background:#0D4478;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">Shop now</a>
            <p style="margin-top:24px;color:#aaa;font-size:12px">You asked to be told when this item returned.
              <a href="${APP_URL}/unsubscribe?email=${encodeURIComponent(alert.email)}" style="color:#aaa">Unsubscribe</a></p>
          </div></div>`
      )
    )
  )

  // Mark as notified only the ones that were actually sent, so a failed send is retried next time.
  const sentEmails = alerts.filter((_, i) => results[i].status === "fulfilled").map((a) => a.id)
  if (sentEmails.length) {
    await prisma.stockAlert.updateMany({ where: { id: { in: sentEmails } }, data: { notified: true } })
  }
}
