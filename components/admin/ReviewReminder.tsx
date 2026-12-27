import prisma from "@/lib/prisma"
import { Mail, Star } from "lucide-react"
import { AdminCard } from "@/components/admin/ui/AdminCard"
import SendWhatsApp from "@/components/admin/SendWhatsApp"
import { fill, phoneKey } from "@/lib/buyers"
import { contacted, winbackSettings } from "@/lib/followUps"
import { REVIEW_PREFIX } from "@/lib/photoReviews"

type Props = { order: { id: string; orderNumber: string; shippingName: string; shippingPhone: string; email: string | null } }

/** On a delivered order: ask for a review by WhatsApp, email or phone, with the message ready. */
export default async function ReviewReminder({ order }: Props) {
  const phone = phoneKey(order.shippingPhone || "")
  const [settings, sent, review] = await Promise.all([
    winbackSettings(),
    contacted("review"),
    prisma.setting.findUnique({ where: { key: REVIEW_PREFIX + order.id }, select: { key: true } }),
  ])
  const link = `https://www.minibunnybd.com/r/${order.id}`
  const body = fill(settings.review, { name: order.shippingName, link })
  const asked = sent.get(phone)?.at

  return (
    <AdminCard>
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <p className="flex items-center gap-2 font-bold"><Star className="h-4 w-4" />Review reminder</p>
          <p className="text-sm text-muted-foreground">
            {review ? "The buyer has sent a review. See Photo reviews." : asked ? `Asked on WhatsApp ${new Date(asked).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" })}.` : "Not asked yet."}
          </p>
        </div>
        {!review && /^01\d{9}$/.test(phone) && <SendWhatsApp kind="review" phone={phone} name={order.shippingName} link={link} />}
        {!review && order.email && (
          <a href={`mailto:${order.email}?subject=${encodeURIComponent(`Mini Bunny order ${order.orderNumber}: your review`)}&body=${encodeURIComponent(body)}`} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:border-primary">
            <Mail className="h-4 w-4" />Email
          </a>
        )}
      </div>
    </AdminCard>
  )
}
