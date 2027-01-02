import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Recursively converts Prisma Decimal objects to plain numbers so data can be
// passed from Server Components to Client Components without serialization errors.
// What we pay for stock must never reach a shopper, so it is dropped unless an admin page asks for it
const dropCost = (key: string, value: unknown) => (key === "costPrice" ? undefined : value)

/** Use on any product data returned by a public route. */
export function withoutCost<T>(data: T): T {
  return JSON.parse(JSON.stringify(data, dropCost))
}

export function serialize<T>(data: T, { keepCost = false } = {}): T {
  return JSON.parse(JSON.stringify(data, (key, value) => {
    if (value !== null && typeof value === 'object' && value.constructor?.name === 'Decimal') {
      return parseFloat(value.toString())
    }
    return keepCost ? value : dropCost(key, value)
  }))
}

export function formatPrice(amount: number): string {
  return `৳${amount.toLocaleString('en-BD')}`
}

/** The crossed-out price, whether it was typed on the product or on one of its sizes. */
export function oldPrice(p: { price: unknown; comparePrice?: unknown; variants?: { comparePrice?: unknown }[] }): number | null {
  // a size with its own sale price has its own regular price, which is not the product's
  const atPrice = (p.variants ?? []).filter((v: any) => v.price == null || Number(v.price) === Number(p.price))
  const best = Number(p.comparePrice) || Math.max(0, ...atPrice.map((v) => Number(v.comparePrice) || 0))
  return best > Number(p.price) ? best : null
}
