import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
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
      <PageHeader title="Email subscribers" description="People who signed up by newsletter or account. Synced to Brevo." />
      <SubscribersClient data={JSON.parse(JSON.stringify(subscribers))} />
      <LoadOlder shown={subscribers.length} limit={limit} step={500} />
    </div>
  )
}
