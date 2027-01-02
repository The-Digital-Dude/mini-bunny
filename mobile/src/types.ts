export type Variant = { id: string; size: string; color: string; sku: string; stock: number; price: number; image?: string }
export type Product = { id: string; name: string; price: number; comparePrice: number | null; isActive: boolean; category: string; images: string[]; variants: Variant[] }

/** "M / Blue", leaving out the placeholders for products without sizes or colours. */
export const variantLabel = (v: { size: string; color: string }) =>
  [v.size, v.color].filter((x) => x && x !== "Default" && x !== "One Size").join(" / ") || "One size"
