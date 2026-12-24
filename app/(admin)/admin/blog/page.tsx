import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import BlogAdminClient from "./BlogAdminClient"

export default async function BlogAdminPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const posts = await prisma.blogPost.findMany({
    include: { category: true },
    orderBy: { createdAt: "desc" },
  })
  return (
    <div>
      <PageHeader title="Blog" description="Write and edit articles. Published posts appear on /blog." />
      <BlogAdminClient data={JSON.parse(JSON.stringify(posts))} />
    </div>
  )
}
