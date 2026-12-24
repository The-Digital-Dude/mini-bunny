"use client"

import { useEffect, useId } from "react"
import { createPortal } from "react-dom"

/** An overlay drawn at the top of the admin theme, so it never inherits a table cell's styles. Escape closes it. */
export default function ThemeOverlay({ onClose, className, children }: { onClose: () => void; className: string; children: React.ReactNode }) {
  useEffect(() => {
    // capture phase: a popup opened over a panel closes first, not both together
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      const open = document.querySelectorAll("[data-theme-overlay]")
      if (open[open.length - 1]?.getAttribute("data-theme-overlay") === id) onClose()
    }
    window.addEventListener("keydown", esc)
    return () => window.removeEventListener("keydown", esc)
  })
  const id = useId()
  return createPortal(
    <div data-theme-overlay={id} className={`fixed inset-0 z-50 flex bg-foreground/30 text-left text-sm text-foreground ${className}`} onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose() }}>
      {children}
    </div>,
    document.querySelector(".admin-theme") || document.body
  )
}
