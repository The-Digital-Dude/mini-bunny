import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import WorkflowsClient from "./WorkflowsClient"

export default async function WorkflowsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const workflows = await prisma.workflow.findMany({
    include: { _count: { select: { runs: true } } },
    orderBy: { createdAt: "desc" },
  })
  return (
    <div>
      <PageHeader title="Automations" description="Send emails, add tags or give store credit automatically." />
      <WorkflowsClient data={JSON.parse(JSON.stringify(workflows))} />
    </div>
  )
}
