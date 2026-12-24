import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import ContactInbox from "./ContactInbox"

export default async function ContactInboxPage() {
  const messages = await prisma.contactMessage.findMany({
    orderBy: { createdAt: "desc" },
    take: 2000,
  })

  const unread = messages.filter((m) => !m.isRead).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        description="Messages from the contact form (latest 100)."
        badge={unread > 0 ? <StatusBadge status="OPEN" label={`${unread} unread`} /> : undefined}
      />
      <ContactInbox messages={messages as any} />
    </div>
  )
}
