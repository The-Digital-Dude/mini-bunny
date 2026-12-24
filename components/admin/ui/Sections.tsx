"use client"

import React, { useState } from "react"
import { useSearchParams } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/admin/ui/Button"

export type SectionItem = {
  id: string
  label: string
  icon?: React.ComponentType<{ className?: string }>
  /** marks the section in the list, e.g. when validation failed inside it */
  error?: boolean
  content: React.ReactNode
}

/** Opens a section by writing it to the address (no navigation, no refetch). */
export function showSection(id: string, param = "section") {
  const q = new URLSearchParams(window.location.search)
  q.set(param, id)
  // a new top tab starts at its first section
  if (param === "tab") q.delete("section")
  window.history.replaceState(null, "", `?${q}`)
}

/**
 * One section at a time. A section mounts when first opened and then stays mounted
 * (only hidden), so typed values are never lost by switching.
 * rail: list on the left (chips on phone). tabs: row above the content.
 */
export function Sections({
  sections,
  param = "section",
  layout = "rail",
  label = "Sections",
  className,
}: {
  sections: SectionItem[]
  param?: string
  layout?: "rail" | "tabs"
  label?: string
  className?: string
}) {
  const wanted = useSearchParams().get(param)
  const [last, setLast] = useState(sections[0]?.id)
  const active = sections.some((s) => s.id === wanted) ? wanted! : sections.some((s) => s.id === last) ? last : sections[0]?.id
  const [visited, setVisited] = useState<string[]>([])
  if (active !== last) setLast(active)
  if (active && !visited.includes(active)) setVisited([...visited, active])
  const rail = layout === "rail"

  return (
    <div className={cn("min-w-0", rail ? "flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6" : "space-y-4", className)}>
      <nav
        aria-label={label}
        className={cn(
          "flex gap-1.5 overflow-x-auto pb-1 print:hidden",
          rail && "lg:sticky lg:top-20 lg:w-48 lg:shrink-0 lg:flex-col lg:overflow-visible lg:pb-0"
        )}
      >
        {sections.map(({ id, label: text, icon: Icon, error }) => (
          <button
            key={id}
            type="button"
            aria-current={id === active ? "true" : undefined}
            onClick={() => showSection(id, param)}
            className={cn(
              "flex min-h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-3 text-left text-sm font-medium transition-colors",
              id === active
                ? "bg-secondary font-semibold text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
              rail && id !== active && "border border-border lg:border-transparent",
              rail && id === active && "border border-transparent"
            )}
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            {text}
            {error && <span className="h-1.5 w-1.5 rounded-full bg-danger" aria-label="has errors" />}
          </button>
        ))}
      </nav>
      <div className="min-w-0 flex-1">
        {sections.map((s) =>
          s.id === active || visited.includes(s.id) ? (
            // a required field in a hidden section reveals its section
            <div key={s.id} hidden={s.id !== active} onInvalidCapture={() => showSection(s.id, param)} className="space-y-4">
              {s.content}
            </div>
          ) : null
        )}
      </div>
    </div>
  )
}

/** Titled card with a compact two-column grid; give a child `sm:col-span-2` to make it full width. */
export function FormSection({
  title,
  description,
  children,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card shadow-bunny-soft", className)}>
      <div className="border-b border-border px-5 py-3.5">
        <h2 className="font-heading text-base font-bold text-foreground">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-2">{children}</div>
    </section>
  )
}

/** Save button that stays in view at the bottom of a long form (above the phone bottom bar). */
export function SaveBar({
  onSave,
  saving,
  label = "Save",
  hint,
  type = "button",
}: {
  onSave?: () => void
  saving?: boolean
  label?: string
  hint?: React.ReactNode
  type?: "button" | "submit"
}) {
  return (
    <div className="sticky bottom-20 z-10 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 px-4 py-2.5 shadow-bunny-soft backdrop-blur md:bottom-4">
      <p className="min-w-0 text-xs text-muted-foreground">{hint}</p>
      <Button type={type} onClick={onSave} loading={saving}>{saving ? "Saving…" : label}</Button>
    </div>
  )
}
