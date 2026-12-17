import prisma from "@/lib/prisma"
import LoadOlder, { listLimit } from "@/components/admin/LoadOlder"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import SubscribersClient from "./SubscribersClient"

export const dynamic = "force-dynamic"

export default async function SubscribersPage({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  const limit = listLimit((await searchParams).limit, 500)
  const session = await requireAdmin()
  if (!session) redirect("/login")

  const subscribers = await prisma.marketingSubscriber.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Marketing Subscribers</h1>
        <p className="text-sm text-muted-foreground mt-1">Customers subscribed via newsletter signup or account registration. Synced to Brevo.</p>
      </div>
      <SubscribersClient data={JSON.parse(JSON.stringify(subscribers))} />
      <LoadOlder shown={subscribers.length} limit={limit} step={500} />
    </div>
  )
}
