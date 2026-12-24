import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { PageClient } from "./PageClient"

export default async function PagesAdminPage() {
  const pages = await prisma.page.findMany({ orderBy: { slug: "asc" } })

  const formatted = pages.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    content: p.content,
    isPublished: p.isPublished,
    updatedAt: p.updatedAt.toISOString(),
  }))

  return (
    <div className="space-y-4">
      <PageHeader title="Pages & policies" description="Publish a page with the address faq, about, returns, warranty, size-guide or contact to replace the built-in text." />
      <PageClient data={formatted} />
    </div>
  )
}
