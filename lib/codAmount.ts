/**
 * Cash the courier should collect from the customer: whatever is still unpaid.
 * Counts advance deposits and POS/manual part-payments (amountPaid), so a half-paid
 * Facebook order isn't charged in full again at the door.
 */
export function codAmountFor(order: {
  total: unknown
  paymentMethod: string | null
  paymentStatus: string | null
  channel?: string | null
  amountPaid?: unknown
  depositAmount?: unknown
}): number {
  if (order.paymentStatus === "PAID") return 0
  const collectsAtDoor = order.paymentMethod === "COD" || (!!order.channel && order.channel !== "WEBSITE")
  if (!collectsAtDoor) return 0
  const due = Number(order.total || 0) - Number(order.amountPaid || 0) - Number(order.depositAmount || 0)
  return Math.max(0, Math.round(due))
}
