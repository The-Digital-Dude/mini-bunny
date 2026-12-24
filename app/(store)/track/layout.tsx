import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Track Your Order",
  description: "Check where your Mini Bunny parcel is. Enter your order number and phone number to see the latest delivery status anywhere in Bangladesh.",
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
