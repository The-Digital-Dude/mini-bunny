"use client"

import { useEffect, useState } from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { Button } from "@/components/admin/ui/Button"

export interface ConfirmOptions {
  title: string
  description?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** "danger" for delete, cancel and anything that cannot be undone */
  tone?: "default" | "danger"
}

type Request = ConfirmOptions & { resolve: (ok: boolean) => void }
let show: ((r: Request) => void) | null = null

/** Promise-based replacement for window.confirm(). Needs <ConfirmHost/>, which the admin and staff layouts render. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (show) show({ ...options, resolve })
    else resolve(window.confirm([options.title, typeof options.description === "string" ? options.description : ""].join("\n")))
  })
}

export function ConfirmHost() {
  const [request, setRequest] = useState<Request | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    show = (next) => {
      setRequest((prev) => {
        prev?.resolve(false)
        return next
      })
      setOpen(true)
    }
    return () => {
      show = null
    }
  }, [])

  // resolving twice is harmless: a promise keeps its first answer
  const answer = (ok: boolean) => {
    request?.resolve(ok)
    setOpen(false)
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => !v && answer(false)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-[60] bg-foreground/30 backdrop-blur-sm" />
        <DialogPrimitive.Popup role="alertdialog" className="fixed left-1/2 top-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-popover p-5 shadow-2xl">
          <DialogPrimitive.Title className="font-heading text-lg font-bold text-foreground">{request?.title}</DialogPrimitive.Title>
          {request?.description && (
            <DialogPrimitive.Description render={<div />} className="mt-2 text-sm text-muted-foreground">{request.description}</DialogPrimitive.Description>
          )}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => answer(false)}>{request?.cancelLabel ?? "Cancel"}</Button>
            <Button variant={request?.tone === "danger" ? "danger" : "primary"} onClick={() => answer(true)}>{request?.confirmLabel ?? "Confirm"}</Button>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
