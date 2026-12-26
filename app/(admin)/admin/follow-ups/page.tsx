import Link from "next/link"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import SendWhatsApp from "@/components/admin/SendWhatsApp"
import { requireAdmin } from "@/lib/adminAuth"
import { phoneKey } from "@/lib/buyers"
import { contacted, quietBuyers, recent, winbackSettings } from "@/lib/followUps"
import { cartReminderSettings } from "@/lib/cartReminder"
import { cartWhatsAppLink } from "@/lib/cartWhatsApp"
import { bandForMonths, monthsOld } from "@/lib/babyAge"

export const dynamic = "force-dynamic"

const SHOW = 15
const day = 86_400_000

type Row = { key: string; name: string; phone: string; note: string; kind?: string; href?: string; link?: string }

export default async function FollowUpsPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const settings = await winbackSettings()
  const now = Date.now()
  const [pending, carts, delivered, quiet, sentBack, sentReview, sentCart, reminders] = await Promise.all([
    prisma.order.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, select: { id: true, orderNumber: true, shippingName: true, shippingPhone: true, total: true } }),
    prisma.abandonedCart.findMany({ where: { isRecovered: false, phone: { not: null }, updatedAt: { gte: new Date(now - 7 * day) } }, orderBy: { updatedAt: "desc" } }),
    prisma.order.findMany({
      where: { status: "DELIVERED", statusLogs: { some: { status: "DELIVERED", createdAt: { gte: new Date(now - 10 * day), lte: new Date(now - 2 * day) } } } },
      select: { id: true, orderNumber: true, shippingName: true, shippingPhone: true, },
    }),
    quietBuyers(Number(settings.days) || 60),
    contacted("winback"), contacted("review"), contacted("cart"),
    prisma.setting.findMany({ where: { key: { startsWith: "abandoned_" } } }),
  ])
  const [babies, sentBirthday, sentAge] = await Promise.all([
    prisma.babyProfile.findMany({ include: { user: { select: { name: true, phone: true } } } }),
    contacted("birthday"), contacted("age"),
  ])
  const soon = 14 * day
  const birthdays: Row[] = []
  const nextSize: Row[] = []
  for (const b of babies) {
    const phone = phoneKey(b.user.phone || "")
    if (!/^01\d{9}$/.test(phone)) continue
    const next = new Date(b.birthday)
    next.setFullYear(new Date(now).getFullYear())
    if (next.getTime() < now - day) next.setFullYear(next.getFullYear() + 1)
    if (next.getTime() - now <= soon && !recent(sentBirthday.get(phone)?.at, 60))
      birthdays.push({ key: `b${b.id}`, name: b.user.name || "", phone, note: `${b.babyName}'s birthday ${next.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`, kind: "birthday", link: b.babyName })
    const band = bandForMonths(monthsOld(new Date(new Date(b.birthday).getTime() - soon)))
    if (band.code !== bandForMonths(monthsOld(b.birthday)).code && !recent(sentAge.get(phone)?.at, 30))
      nextSize.push({ key: `a${b.id}`, name: b.user.name || "", phone, note: `${b.babyName} is moving to ${band.label}`, kind: "age", link: `${b.babyName}|${band.label}|${band.code}` })
  }
  const template = cartReminderSettings(reminders).abandoned_whatsapp_message

  const groups: { title: string; all: Row[]; more: string; empty: string }[] = [
    { title: "Orders to confirm", more: "/admin/orders/confirm", empty: "All new orders are confirmed.",
      all: pending.map((o) => ({ key: o.id, name: o.shippingName, phone: phoneKey(o.shippingPhone), note: `${o.orderNumber} · ৳${Number(o.total).toLocaleString()}` })) },
    { title: "Unfinished orders, last 7 days", more: "/admin/abandoned-carts", empty: "No unfinished orders to chase.",
      all: carts.filter((c) => /^01\d{9}$/.test(phoneKey(c.phone!)) && !recent(sentCart.get(phoneKey(c.phone!))?.at, 7))
        .map((c) => ({ key: c.id, name: c.name || "", phone: phoneKey(c.phone!), note: `৳${Number(c.subtotal).toLocaleString()} in the cart`, kind: "cart", href: cartWhatsAppLink(template, { ...c, phone: c.phone! }) })) },
    { title: "Ask for a review", more: "/admin/photo-reviews", empty: "No recent deliveries waiting.",
      all: delivered.filter((o) => !recent(sentReview.get(phoneKey(o.shippingPhone))?.at, 30))
        .map((o) => ({ key: o.id, name: o.shippingName, phone: phoneKey(o.shippingPhone), note: `${o.orderNumber} delivered`, kind: "review", link: `https://www.minibunnybd.com/r/${o.id}` })) },
    { title: "Birthdays in two weeks", more: "/admin/points", empty: "No saved birthdays coming up.", all: birthdays },
    { title: "Moving to the next size", more: "/admin/points", empty: "No saved babies changing size soon.", all: nextSize },
    { title: "Win back quiet buyers", more: "/admin/buyers?group=quiet", empty: "Nobody has been quiet long enough.",
      all: quiet.filter((b) => !recent(sentBack.get(b.phone)?.at, 60)).map((b) => ({ key: b.phone, name: b.name, phone: b.phone, note: `${b.orders} orders · ৳${b.spent.toLocaleString()}`, kind: "winback" })) },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Follow-ups" description="Everyone worth a call or message today, most urgent first." />
      {groups.map((g) => (
        <section key={g.title} className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold">{g.title} ({g.all.length})</h2>
            <Link href={g.more} className="inline-flex min-h-10 items-center text-sm font-medium text-bunny-blue">See all</Link>
          </div>
          {g.all.length === 0 && <p className="text-sm text-muted-foreground">{g.empty}</p>}
          {g.all.slice(0, SHOW).map((r) => (
            <div key={r.key} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-3">
              <div className="mr-auto min-w-0">
                <p className="font-semibold">{r.name || "No name"}</p>
                <p className="text-sm text-muted-foreground">{r.phone} · {r.note}</p>
              </div>
              {r.kind
                ? <SendWhatsApp kind={r.kind} phone={r.phone} name={r.name} href={r.href} link={r.link} done />
                : <Link href="/admin/orders/confirm" className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-sm font-semibold">Confirm</Link>}
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}
