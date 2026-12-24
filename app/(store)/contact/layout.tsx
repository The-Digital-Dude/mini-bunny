import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Questions about an order, size or delivery? Call, message or write to Mini Bunny. We help parents across Bangladesh choose and track their orders.",
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
