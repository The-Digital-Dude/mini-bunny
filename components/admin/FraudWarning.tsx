"use client"

import { useEffect, useState } from "react"
import FraudResult from "@/components/admin/FraudResult"
import { highRiskOrders } from "@/lib/riskWarning"

/** Check button for an order, with a red warning when the customer is high risk. */
export default function FraudWarning({ orderId, phone }: { orderId: string; phone: string }) {
  const [high, setHigh] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    highRiskOrders([orderId]).then((list) => setHigh(list.length > 0))
  }, [orderId, open])
  return (
    <div className="space-y-2">
      {high && <p role="alert" className="rounded-xl border border-danger-line bg-danger-soft p-3 text-sm font-semibold text-danger">High risk customer. Confirm by phone before sending.</p>}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="h-10 rounded-xl border border-border px-3.5 text-xs font-semibold">
        {open ? "Hide fraud check" : "Fraud check"}
      </button>
      {open && <FraudResult phone={phone} showOrders={false} />}
    </div>
  )
}
