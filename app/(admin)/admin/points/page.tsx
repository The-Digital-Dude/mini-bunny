import Link from "next/link"
import { redirect } from "next/navigation"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import SendWhatsApp from "@/components/admin/SendWhatsApp"
import { requireAdmin } from "@/lib/adminAuth"
import { winbackSettings } from "@/lib/followUps"
import { getSettings } from "@/lib/loyalty"
import { guestBalances } from "@/lib/points"
import WinbackSettings from "../buyers/WinbackSettings"

export const dynamic = "force-dynamic"
const PER_PAGE = 30

export default async function PointsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const [balances, rate, settings] = await Promise.all([guestBalances(), getSettings(), winbackSettings()])
  const list = balances.filter((b) => b.points > 0).sort((a, b) => b.points - a.points)
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const page = Math.min(pages, Math.max(1, Number((await searchParams).page) || 1))

  return (
    <div className="space-y-4">
      <PageHeader title="Buyer points" description={`1 point for every ৳${rate.pointsPerTaka} delivered; ${rate.redemptionRate} points are worth ৳1. Buyers with an account see theirs on the website.`} />
      <WinbackSettings settings={settings} kind="points" label="Points message" tags="{name} {points} {value}" />
      <WinbackSettings settings={settings} kind="coupon" label="Coupon message" tags="{name} {value} {code}" />
      <WinbackSettings settings={settings} kind="review" label="Review request" tags="{name} {link}" />
      <WinbackSettings settings={settings} kind="birthday" label="Birthday message" tags="{name} {baby}" />
      <WinbackSettings settings={settings} kind="age" label="Next size message" tags="{name} {baby} {age} {link}" />
      {!list.length && <p className="text-sm text-muted-foreground">Nobody has points yet. They appear when parcels are delivered.</p>}
      {list.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((b) => (
        <div key={b.phone} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <div className="mr-auto">
            <p className="font-bold">{b.name || "No name"}</p>
            <p className="text-sm text-muted-foreground">{b.phone} · {b.points} points · worth ৳{b.value}</p>
          </div>
          <SendWhatsApp kind="points" phone={b.phone} name={b.name} />
          {b.value >= 1 && <SendWhatsApp kind="coupon" phone={b.phone} name={b.name} label="Send as coupon" />}
        </div>
      ))}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-4 text-sm">
          {page > 1 && <Link href={`/admin/points?page=${page - 1}`}>Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={`/admin/points?page=${page + 1}`}>Next</Link>}
        </div>
      )}
    </div>
  )
}
