"use client"

import React from "react"
import { Inbox, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { EmptyState } from "@/components/admin/ui/EmptyState"

export interface Column<T> {
  key: string
  header: React.ReactNode
  cell: (row: T) => React.ReactNode
  align?: "left" | "right" | "center"
  /** card heading on phones */
  primary?: boolean
  hideOnPhone?: boolean
  className?: string
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => React.Key
  loading?: boolean
  empty?: { title: string; description?: string; icon?: LucideIcon; action?: React.ReactNode }
  /** buttons at the end of each row / bottom of each card */
  actions?: (row: T) => React.ReactNode
  onRowClick?: (row: T) => void
  className?: string
}

const alignClass = { left: "text-left", right: "text-right", center: "text-center" }

/** Table from md up, one card per row on phones. */
export function DataTable<T>({ columns, rows, rowKey, loading, empty, actions, onRowClick, className }: DataTableProps<T>) {
  if (loading) {
    return (
      <div aria-busy="true" aria-label="Loading" className="animate-pulse space-y-2">
        {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 rounded-xl bg-muted" />)}
      </div>
    )
  }
  if (!rows.length) {
    return <EmptyState icon={empty?.icon ?? Inbox} title={empty?.title ?? "Nothing here yet"} description={empty?.description} action={empty?.action} />
  }

  const heading = columns.find((c) => c.primary) ?? columns[0]
  const rest = columns.filter((c) => c !== heading && !c.hideOnPhone)
  // clicks on a button or link inside a row must not also open the row
  const open = (row: T) => (e: React.MouseEvent) => {
    if (!(e.target as HTMLElement).closest("a,button,input,select,label")) onRowClick?.(row)
  }

  return (
    <div className={className}>
      <div className="hidden overflow-x-auto rounded-2xl border border-border bg-card md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted text-xs text-muted-foreground">
            <tr>
              {columns.map((c) => <th key={c.key} scope="col" className={cn("px-4 py-3 font-semibold", alignClass[c.align ?? "left"], c.className)}>{c.header}</th>)}
              {actions && <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={rowKey(row)} onClick={onRowClick ? open(row) : undefined} className={cn("hover:bg-accent/60", onRowClick && "cursor-pointer")}>
                {columns.map((c) => <td key={c.key} className={cn("px-4 py-3 align-middle", alignClass[c.align ?? "left"], c.className)}>{c.cell(row)}</td>)}
                {actions && <td className="px-4 py-2"><div className="flex justify-end gap-1.5">{actions(row)}</div></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} onClick={onRowClick ? open(row) : undefined} className="rounded-2xl border border-border bg-card p-4">
            <div className="font-semibold text-foreground">
              {onRowClick ? <button type="button" onClick={() => onRowClick(row)} className="w-full text-left">{heading.cell(row)}</button> : heading.cell(row)}
            </div>
            <dl className="mt-2 space-y-1.5 text-sm">
              {rest.map((c) => (
                <div key={c.key} className="flex items-center justify-between gap-4">
                  <dt className="text-xs font-semibold text-muted-foreground">{c.header}</dt>
                  <dd className="min-w-0 text-right">{c.cell(row)}</dd>
                </div>
              ))}
            </dl>
            {actions && <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-border pt-3">{actions(row)}</div>}
          </li>
        ))}
      </ul>
    </div>
  )
}
