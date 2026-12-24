"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { apiAction } from "@/components/admin/ui/apiAction"
import { Button, buttonClass } from "@/components/admin/ui/Button"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { statusLabel } from "@/components/admin/ui/StatusBadge"
import { confirmBooking, okToBook } from "@/lib/riskWarning"

// the same forward order the status route allows staff
const STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"]

type Parcel = Parameters<typeof confirmBooking>[1]

export default function StaffActions({ id, status, booked, parcel, cod }: { id: string; status: string; booked: boolean; parcel: Parcel; cod: number }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const open = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED"].includes(status)
  // a partly delivered order is settled by an admin, so staff get no status buttons for it
  const next = open ? STEPS.slice(STEPS.indexOf(status) + 1) : []

  const send = async (url: string, method: "PATCH" | "POST", body: object, done: string) => {
    setBusy(true)
    const res = await apiAction(url, { method, body, success: done, error: "Failed" })
    setBusy(false)
    if (res.ok) router.refresh()
  }

  const mark = async (s: string) => {
    if (await confirmDialog({ title: `Mark ${parcel.orderNumber} as "${statusLabel(s)}"?`, description: "You cannot move it back.", confirmLabel: "Yes, mark it" }))
      send(`/api/admin/orders/${id}/status`, "PATCH", { status: s }, "Updated")
  }

  const book = async (courier: "steadfast" | "carrybee") => {
    if (await confirmBooking(statusLabel(courier), parcel, cod) && await okToBook([id]))
      send(`/api/courier/${courier}`, "POST", { orderId: id }, "Parcel booked")
  }

  return (
    <div className="flex flex-wrap gap-2">
      {next.map((s) => (
        <Button key={s} size="sm" variant="secondary" disabled={busy} onClick={() => mark(s)}>
          Mark {statusLabel(s).toLowerCase()}
        </Button>
      ))}
      {open && !booked && (["steadfast", "carrybee"] as const).map((c) => (
        <Button key={c} size="sm" disabled={busy} onClick={() => book(c)}>
          Book {statusLabel(c)}
        </Button>
      ))}
      <a className={buttonClass("secondary", "sm")} target="_blank" rel="noreferrer" href={`/print/orders/${id}/packing-slip`}>Packing slip</a>
    </div>
  )
}
