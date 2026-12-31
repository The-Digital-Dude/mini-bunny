"use client"

import { pageSize } from "@/lib/pageSize"
import PageSizeSelect from "@/components/admin/PageSizeSelect"
import PageNumbers from "@/components/admin/PageNumbers"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"

export default function AdminPagination({
  page,
  totalPages,
  basePath,
}: {
  page: number
  totalPages: number
  basePath: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()

  // stays while a size is chosen, so it can be changed back
  if (totalPages <= 1 && !searchParams.get("per")) return null

  const resize = (size: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("per", String(size))
    params.delete("page")
    router.push(`${basePath}?${params.toString()}`)
  }

  const goTo = (p: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", p.toString())
    router.push(`${basePath}?${params.toString()}`)
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t">
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </p>
      <PageSizeSelect value={pageSize(searchParams.get("per"))} onChange={resize} />
      <div className="flex flex-wrap items-center gap-1">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => goTo(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>
        <PageNumbers page={page} totalPages={totalPages} onPage={goTo} />
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => goTo(page + 1)}>
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
