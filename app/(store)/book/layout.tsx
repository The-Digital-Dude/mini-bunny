import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Book a Visit",
  description: "Book a time with Mini Bunny for help with sizes, gifts and baby essentials. Choose a date that suits you and we will confirm your booking.",
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
