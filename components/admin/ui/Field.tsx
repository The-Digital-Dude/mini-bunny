"use client"

import React, { useId } from "react"
import { cn } from "@/lib/utils"

/** Class for plain <input>, <select> and <textarea> in admin. */
export const controlClass =
  "w-full min-h-10 rounded-xl border border-input bg-card px-3 py-2 text-base text-foreground placeholder:text-muted-foreground disabled:opacity-60 aria-invalid:border-danger sm:text-sm"

export interface FieldProps {
  label: React.ReactNode
  hint?: React.ReactNode
  error?: React.ReactNode
  required?: boolean
  className?: string
  /** exactly one control element; Field gives it the id the label points to */
  children: React.ReactElement<{ id?: string; "aria-describedby"?: string; "aria-invalid"?: boolean; "aria-required"?: boolean }>
}

export function Field({ label, hint, error, required, className, children }: FieldProps) {
  const auto = useId()
  const id = children.props.id ?? auto
  const note = error || hint
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-semibold text-foreground">
        {label}
        {required && <span className="ml-0.5 text-danger" aria-hidden="true">*</span>}
      </label>
      {React.cloneElement(children, {
        id,
        "aria-describedby": note ? `${id}-note` : undefined,
        "aria-invalid": error ? true : undefined,
        "aria-required": required || undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={cn("text-xs", error ? "font-semibold text-danger" : "text-muted-foreground")}>{note}</p>
      )}
    </div>
  )
}
