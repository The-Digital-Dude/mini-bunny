import { createElement } from "react"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"

/** Orders among these that are marked high risk. Calls no outside service. */
export async function highRiskOrders(ids: string[]): Promise<{ id: string; orderNumber: string }[]> {
  const res = await fetch(`/api/admin/fraud-check?orders=${ids.map(encodeURIComponent).join(",")}`).catch(() => null)
  return res?.ok ? (await res.json()).high : []
}

/** Ask before booking a parcel for a high-risk customer. */
export async function okToBook(ids: string[]) {
  const high = await highRiskOrders(ids)
  return !high.length || confirmDialog({
    title: "High risk customer. Book anyway?",
    description: `Marked high risk: ${high.map((o) => o.orderNumber).join(", ")}. Confirm by phone before sending.`,
    confirmLabel: "Book anyway",
    tone: "danger",
  })
}

type Parcel = {
  orderNumber: string
  shippingName?: string | null
  shippingPhone?: string | null
  shippingAddress?: string | null
  shippingArea?: string | null
  shippingDistrict?: string | null
}

/** Booking creates a real parcel, so show who it goes to and what the rider collects first. */
export function confirmBooking(courier: string, order: Parcel, cod: number) {
  const line = (label: string, value: string) =>
    createElement("p", { key: label }, createElement("b", { className: "text-foreground" }, label + ": "), value)
  return confirmDialog({
    title: `Book a real ${courier} parcel for ${order.orderNumber}?`,
    description: createElement(
      "div",
      { className: "space-y-1" },
      line("Name", [order.shippingName, order.shippingPhone].filter(Boolean).join(" · ") || "Not given"),
      line("Address", [order.shippingAddress, order.shippingArea, order.shippingDistrict].filter(Boolean).join(", ") || "Not given"),
      line("Cash to collect", `৳${cod.toLocaleString()}`),
    ),
    confirmLabel: "Book parcel",
  })
}
