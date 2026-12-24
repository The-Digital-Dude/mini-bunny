import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import GiftCardsClient from "./GiftCardsClient"

export default async function GiftCardsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const cards = await prisma.giftCard.findMany({ orderBy: { createdAt: "desc" } })
  return (
    <div>
      <PageHeader title="Gift cards" description="Sell or give gift cards. The code is emailed to the recipient." />
      <GiftCardsClient data={JSON.parse(JSON.stringify(cards))} />
    </div>
  )
}
