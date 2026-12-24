import React from "react"
import { cn } from "@/lib/utils"

export type StatusType =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED"
  | "PARTIALLY_DELIVERED"
  | "PAID"
  | "UNPAID"
  | "REFUNDED"
  | "ACTIVE"
  | "INACTIVE"
  | "DRAFT"
  | "OUT_OF_STOCK"
  | "LOW_STOCK"
  | "IN_STOCK"
  | string

interface StatusBadgeProps {
  status: StatusType
  label?: string
  /** overrides the colour for this status */
  tone?: StatusTone
  className?: string
  dot?: boolean
  size?: "sm" | "md" | "lg"
}

const toneClass = {
  success: "bg-success-soft text-success border-success-line",
  warning: "bg-warning-soft text-warning border-warning-line",
  danger: "bg-danger-soft text-danger border-danger-line",
  info: "bg-info-soft text-info border-info-line",
  neutral: "bg-muted text-muted-foreground border-border",
}
export type StatusTone = keyof typeof toneClass

/** Plain-language label and colour for every status code in the database. */
export const STATUS: Record<string, [string, StatusTone]> = {
  PENDING: ["Pending", "warning"],
  UNPAID: ["Unpaid", "warning"],
  LOW_STOCK: ["Low stock", "warning"],
  PENDING_VERIFICATION: ["Check payment", "warning"],
  PENDING_PICKUP: ["Waiting for pickup", "warning"],
  PARTIAL: ["Part paid", "warning"],
  PAUSED: ["Paused", "warning"],
  PARTIALLY_DELIVERED: ["Partly delivered", "warning"],
  OPEN: ["Open", "warning"],
  CONFIRMED: ["Confirmed", "info"],
  PROCESSING: ["Processing", "info"],
  PACKED: ["Packed", "info"],
  PICKED_UP: ["Picked up", "info"],
  SHIPPED: ["Shipped", "info"],
  IN_TRANSIT: ["On the way", "info"],
  SUBMITTED: ["Sent to courier", "info"],
  RETURN_APPROVED: ["Return approved", "info"],
  SCHEDULED: ["Scheduled", "info"],
  DELIVERED: ["Delivered", "success"],
  PAID: ["Paid", "success"],
  ACTIVE: ["Active", "success"],
  IN_STOCK: ["In stock", "success"],
  APPROVED: ["Approved", "success"],
  COMPLETED: ["Completed", "success"],
  RECEIVED: ["Received", "success"],
  SUCCESS: ["Done", "success"],
  SENT: ["Sent", "success"],
  SUBSCRIBED: ["Subscribed", "success"],
  CANCELLED: ["Cancelled", "danger"],
  RETURNED: ["Returned", "danger"],
  REJECTED: ["Rejected", "danger"],
  FAILED: ["Failed", "danger"],
  OUT_OF_STOCK: ["Out of stock", "danger"],
  EXPIRED: ["Expired", "danger"],
  INACTIVE: ["Inactive", "neutral"],
  DRAFT: ["Draft", "neutral"],
  REFUNDED: ["Refunded", "neutral"],
  SKIPPED: ["Skipped", "neutral"],

  // payment methods
  COD: ["Cash on delivery", "neutral"],
  BKASH: ["bKash", "neutral"],
  NAGAD: ["Nagad", "neutral"],
  SSLCOMMERZ: ["SSLCommerz", "neutral"],
  UDDOKTAPAY: ["UddoktaPay", "neutral"],
}

/** "SOME_CODE" to "Some code", for codes with no entry above. */
export function statusLabel(status: string) {
  const code = (status || "").toUpperCase()
  if (STATUS[code]) return STATUS[code][0]
  const words = code.replace(/_/g, " ").toLowerCase()
  return words ? words[0].toUpperCase() + words.slice(1) : "Unknown"
}

export function StatusBadge({
  status,
  label,
  tone,
  className,
  dot = true,
  size = "md",
}: StatusBadgeProps) {
  const sizeClasses = {
    sm: "px-1.5 py-0.5 text-[11px] gap-1",
    md: "px-2.5 py-1 text-xs gap-1.5",
    lg: "px-3 py-1.5 text-sm gap-2",
  }

  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap font-semibold rounded-full border",
        toneClass[tone ?? STATUS[(status || "").toUpperCase()]?.[1] ?? "neutral"],
        sizeClasses[size],
        className
      )}
    >
      {dot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />}
      <span>{label || statusLabel(status)}</span>
    </span>
  )
}
