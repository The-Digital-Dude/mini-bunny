import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import CheckoutFieldsClient from "./CheckoutFieldsClient"

export default async function CheckoutFieldsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const fields = await prisma.checkoutField.findMany({ orderBy: [{ step: "asc" }, { sortOrder: "asc" }] })
  return (
    <div>
      <PageHeader title="Checkout fields" description="Extra questions at checkout, like a gift message or delivery note." />
      <CheckoutFieldsClient data={JSON.parse(JSON.stringify(fields))} />
    </div>
  )
}
