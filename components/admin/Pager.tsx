"use client"

import { PAGE_SIZES } from "@/lib/pageSize"
import PageSizeSelect from "@/components/admin/PageSizeSelect"
import { useEffect, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * Client-side pagination for lists that are already loaded in the browser.
 * The page resets to 1 whenever the list length changes (search, filter, add, delete).
 */
export function usePagination<T>(items: T[], initialSize = 20) {
  const [page, setPage] = useState(1)
  const [pageSize, setSize] = useState(PAGE_SIZES.includes(initialSize) ? initialSize : 20)
  const setPageSize = (size: number) => { setSize(size); setPage(1) }
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))

  useEffect(() => {
    setPage((p) => Math.min(p, totalPages))
  }, [totalPages])

  const pageItems = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize]
  )

  return { page, setPage, totalPages, pageItems, total: items.length, pageSize, setPageSize }
}

export function Pager({
  page,
  totalPages,
  total,
  pageSize,
  onPage,
  setPageSize,
}: {
  page: number
  totalPages: number
  total: number
  pageSize: number
  onPage: (p: number) => void
  setPageSize?: (size: number) => void
}) {
  if (total <= PAGE_SIZES[0]) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-3 border-t">
      <p className="text-sm text-muted-foreground">
        {from}–{to} of {total} · Page {page} of {totalPages}
      </p>
      {setPageSize && <PageSizeSelect value={pageSize} onChange={setPageSize} />}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
