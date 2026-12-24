import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import StoreCreditClient from "./StoreCreditClient"

export default async function StoreCreditPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const credits = await prisma.storeCredit.findMany({
    include: { user: { select: { name: true, email: true } } },
    orderBy: { updatedAt: "desc" },
  })
  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  })
  return (
    <div>
      <PageHeader title="Store credit" description="Add or deduct customer store credit. It is used automatically at checkout." />
      <StoreCreditClient data={JSON.parse(JSON.stringify(credits))} customers={JSON.parse(JSON.stringify(customers))} />
    </div>
  )
}
