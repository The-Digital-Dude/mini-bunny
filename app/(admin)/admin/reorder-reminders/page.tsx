import prisma from "@/lib/prisma"
import { pageSize } from "@/lib/pageSize"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { dueReminders, reorderSettings } from "@/lib/reorderReminders"
import ReorderReminders from "./ReorderReminders"

export const dynamic = "force-dynamic"

export default async function ReorderRemindersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const [{ days, emailOn }, categories, sp] = await Promise.all([
    reorderSettings(),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    searchParams,
  ])
  const due = await dueReminders(days)
  const PER_PAGE = pageSize((sp as { size?: string }).size)
  const pages = Math.max(1, Math.ceil(due.length / PER_PAGE))
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1))

  return (
    <div className="space-y-6">
      <PageHeader title="Reorder reminders" description="Customers whose lotion, food or care items are probably running low." />
      <ReorderReminders due={due.slice((page - 1) * PER_PAGE, page * PER_PAGE)} total={due.length} page={page} pages={pages} categories={categories} days={days} emailOn={emailOn} />
    </div>
  )
}
