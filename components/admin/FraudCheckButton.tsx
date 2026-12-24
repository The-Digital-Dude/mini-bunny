"use client"

import { useState } from "react"
import { ShieldCheck, X } from "lucide-react"
import FraudResult from "@/components/admin/FraudResult"
import ThemeOverlay from "@/components/admin/ThemeOverlay"
import { statusLabel } from "@/components/admin/ui/StatusBadge"

export const RISK_TONE: Record<string, string> = {
  HIGH: "border-danger-line bg-danger-soft text-danger",
  MEDIUM: "border-warning-line bg-warning-soft text-warning",
  LOW: "border-success-line bg-success-soft text-success",
  NEW: "border-border bg-card text-muted-foreground",
}

/** Opens a customer's fraud summary. Nothing is looked up until it is pressed. */
export default function FraudCheckButton({ phone, name, level }: { phone: string; name?: string; level?: string }) {
  const [open, setOpen] = useState(false)
  const [checked, setChecked] = useState("")
  const shown = checked || level
  return (
    <>
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(true) }} aria-label={`Fraud check for ${name || phone}`}
        className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold hover:border-bunny-blue-300 ${RISK_TONE[shown || "NEW"]}`}>
        <ShieldCheck className="h-3.5 w-3.5" />
        {shown && shown !== "NEW" ? `${statusLabel(shown)} risk` : checked === "NEW" ? "No history" : "Check"}
      </button>
      {open && (
        <ThemeOverlay onClose={() => setOpen(false)} className="items-end justify-center sm:items-center sm:p-4">
          <div role="dialog" aria-modal="true" aria-label="Fraud check" className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-3xl bg-background shadow-xl sm:rounded-3xl">
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <div className="flex-1">
                <p className="font-heading text-base font-bold">{name || "Fraud check"}</p>
                <p className="font-mono text-xs text-muted-foreground">{phone}</p>
              </div>
              <button type="button" autoFocus aria-label="Close" onClick={() => setOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-muted"><X className="h-4 w-4" /></button>
            </div>
            <div className="overflow-y-auto p-5">
              <FraudResult phone={phone} onLevel={setChecked} />
            </div>
          </div>
        </ThemeOverlay>
      )}
    </>
  )
}
