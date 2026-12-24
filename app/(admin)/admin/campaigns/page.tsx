import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import CampaignComposer from "./CampaignComposer"

export default async function CampaignsPage() {
  const [campaigns, subscriberCount] = await Promise.all([
    prisma.emailCampaign.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.marketingSubscriber.count({ where: { status: "subscribed" } }),
  ])

  return (
    <div className="space-y-6">
      <PageHeader title="Email campaigns" description="Write an email and send it to everyone who subscribed." />
      <CampaignComposer campaigns={campaigns as any} subscriberCount={subscriberCount} />
    </div>
  )
}
