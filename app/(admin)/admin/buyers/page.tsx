import Link from "next/link"
import { redirect } from "next/navigation"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import SendWhatsApp from "@/components/admin/SendWhatsApp"
import { requireAdmin } from "@/lib/adminAuth"
import { buyersFrom, GROUPS, type GroupId } from "@/lib/buyers"
import { contacted, loadOrders, recent, winbackSettings } from "@/lib/followUps"
import WinbackSettings from "./WinbackSettings"

export const dynamic = "force-dynamic"

const PER_PAGE = 30
const chip = "inline-flex min-h-10 items-center rounded-xl border px-3 text-sm font-medium"

export default async function BuyersPage({ searchParams }: { searchParams: Promise<{ group?: string; days?: string; page?: string }> }) {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const sp = await searchParams
  const group = (GROUPS.find(([id]) => id === sp.group)?.[0] ?? "quiet") as GroupId
  const settings = await winbackSettings()
  const days = Number(sp.days) > 0 ? Number(sp.days) : Number(settings.days) || 60
  const kind = group === "quiet" ? "winback" : group
  const [rows, sent] = await Promise.all([loadOrders(), contacted(kind)])
  const all = buyersFrom(rows, days)
  const list = all.filter((b) => b.groups.includes(group))
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1))
  const to = (p: number) => `/admin/buyers?group=${group}&days=${days}&page=${p}`
  const date = (d: Date | string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" })

  return (
    <div className="space-y-4">
      <PageHeader title="Buyer groups" description={`${all.length} buyers, grouped from their orders. Messages are sent by you from WhatsApp.`} />
      <nav className="flex flex-wrap gap-2" aria-label="Groups">
        {GROUPS.map(([id, label]) => (
          <Link key={id} href={`/admin/buyers?group=${id}&days=${days}`} aria-current={id === group ? "page" : undefined}
            className={`${chip} ${id === group ? "border-primary bg-secondary text-primary" : "border-border"}`}>
            {label} ({all.filter((b) => b.groups.includes(id)).length})
          </Link>
        ))}
      </nav>
      <p className="text-sm text-muted-foreground">{GROUPS.find(([id]) => id === group)![2]}.</p>
      {group === "quiet" && (
        <div className="flex gap-2">
          {[30, 60, 90].map((d) => <Link key={d} href={`/admin/buyers?group=quiet&days=${d}`} className={`${chip} ${d === days ? "border-primary bg-secondary text-primary" : "border-border"}`}>{d}+ days</Link>)}
        </div>
      )}
      {group !== "risky" && <WinbackSettings settings={settings} group={group} />}
      {list.length === 0 && <p className="text-sm text-muted-foreground">Nobody is in this group yet.</p>}
      {list.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((b) => {
        const last = sent.get(b.phone)
        return (
          <div key={b.phone} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="mr-auto min-w-0">
              <p className="font-bold">{b.name || "No name"}</p>
              <p className="text-sm text-muted-foreground">{b.phone} · {b.orders} orders · ৳{b.spent.toLocaleString()} delivered · last {date(b.lastAt)}</p>
              {recent(last?.at, 30) && <p className="text-xs font-semibold text-success">Messaged {date(last!.at!)}{last!.code ? `, code ${last!.code}` : ""}</p>}
            </div>
            {group === "risky" ? <a href={`/admin/customers/${b.phone}`} className={`${chip} border-border`}>History</a> : <SendWhatsApp kind={kind} phone={b.phone} name={b.name} />}
          </div>
        )
      })}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-4 text-sm">
          {page > 1 && <Link href={to(page - 1)} className={`${chip} border-border`}>Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={to(page + 1)} className={`${chip} border-border`}>Next</Link>}
        </div>
      )}
    </div>
  )
}
