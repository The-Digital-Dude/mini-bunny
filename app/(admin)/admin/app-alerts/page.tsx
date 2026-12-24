import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { subscriberCount } from "@/lib/push"
import SendAlert from "./SendAlert"

export const dynamic = "force-dynamic"

export default async function AppAlertsPage() {
  const count = await subscriberCount()
  return (
    <div className="space-y-6">
      <PageHeader title="App notifications" description="Send an offer to phones that asked for notifications. Order updates are sent automatically." />
      <SendAlert count={count} />
    </div>
  )
}
