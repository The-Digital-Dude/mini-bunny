import { create } from "zustand"

// Add-ons ticked on a product page, read by the Add to Bag button.
type Picked = { id: string; value?: string; label: string; price: number }
export const useAddonStore = create<{
  picked: Record<string, Picked[]>
  setPicked: (productId: string, list: Picked[]) => void
}>((set) => ({
  picked: {},
  setPicked: (productId, list) => set((s) => ({ picked: { ...s.picked, [productId]: list } })),
}))
