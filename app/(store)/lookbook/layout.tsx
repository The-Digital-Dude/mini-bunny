import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Lookbook",
  description: "Get ideas from the Mini Bunny lookbook: baby and kids outfits, shoes and accessories styled together, ready to order online in Bangladesh.",
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
