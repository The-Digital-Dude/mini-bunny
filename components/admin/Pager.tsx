"use client"

import { PAGE_SIZES } from "@/lib/pageSize"
import PageSizeSelect from "@/components/admin/PageSizeSelect"
import PageNumbers from "@/components/admin/PageNumbers"
import { useEffect, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * Client-side pagination for lists that are already loaded in the browser.
 * The page resets to 1 whenever the list length changes (search, filter, add, delete).
 */
export function usePagination<T>(items: T[], initialSize = 20) {
  const [wanted, setWanted] = useState(1)
  const [pageSize, setSize] = useState(PAGE_SIZES.includes(initialSize) ? initialSize : 20)
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  // not clamped in state: a list still loading must not throw away the page asked for
  const page = Math.min(wanted, totalPages)

  // read after mounting, so the server and first browser render match
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const per = Number(q.get("per"))
    if (PAGE_SIZES.includes(per)) setSize(per)
    setWanted(Math.max(1, Number(q.get("page")) || 1))
  }, [])

  const remember = (key: string, value: number, drop?: string) => {
    const url = new URL(window.location.href)
    url.searchParams.set(key, String(value))
    if (drop) url.searchParams.delete(drop)
    window.history.replaceState(window.history.state, "", url)
  }
  const setPage = (p: number) => { setWanted(p); remember("page", p) }
  const setPageSize = (size: number) => { setSize(size); setWanted(1); remember("per", size, "page") }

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
      <div className="flex flex-wrap items-center gap-1">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>
        <PageNumbers page={page} totalPages={totalPages} onPage={onPage} />
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
