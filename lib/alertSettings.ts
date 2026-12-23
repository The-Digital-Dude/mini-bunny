export const ALERT_TYPES = [
  ["order", "New website orders"],
  ["courier", "Courier updates (delivered, returned, cancelled, held)"],
  ["return", "Returns, exchanges and partial deliveries"],
  ["stuck", "Orders stuck (not booked, or no courier result)"],
  ["inventory", "Low and out of stock"],
  ["message", "Reviews, product questions, back-in-stock requests"],
  ["cart", "Abandoned carts with a phone number"],
  ["gift_card", "Gift card payments to verify"],
] as const

export type AlertSettings = {
  off: string[]
  sound: boolean
  email: boolean
  lowStock: number
  bookDays: number
  shipDays: number
}

export function parseAlertSettings(value?: string | null): AlertSettings {
  let v: any = {}
  try {
    v = JSON.parse(value || "{}")
  } catch {}
  const num = (x: unknown, d: number) => (Number(x) >= 1 ? Math.floor(Number(x)) : d)
  return {
    off: Array.isArray(v.off) ? v.off.map(String) : [],
    sound: v.sound !== false,
    email: v.email === true,
    lowStock: num(v.lowStock, 5),
    bookDays: num(v.bookDays, 1),
    shipDays: num(v.shipDays, 5),
  }
}
