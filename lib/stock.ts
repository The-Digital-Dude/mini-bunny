import type { Prisma, PrismaClient } from "@prisma/client"
import { sendAdminLowStockAlert } from "@/lib/email"
import { notifyStockAlerts } from "@/lib/stockAlert"

/** Same threshold the admin dashboard uses for "running low". */
export const LOW_STOCK_THRESHOLD = 5

/**
 * Single place that changes ProductVariant.stock. Every sale, cancellation, purchase
 * receipt and manual adjustment goes through here so each change is guarded
 * (stock never goes negative) and recorded as a STOCK_MOVEMENT audit entry.
 * Pass the transaction client so the movement is saved atomically with the order.
 */
type Db = Prisma.TransactionClient | PrismaClient

export type StockReason =
  | "SALE"
  | "SALE_CANCELLED"
  | "PURCHASE_RECEIVED"
  | "MANUAL_ADJUSTMENT"
  | "RETURN"

async function record(db: Db, variantId: string, delta: number, reason: StockReason, ref?: string, stockAfter?: number) {
  await db.auditLog.create({
    data: {
      action: "STOCK_MOVEMENT",
      entityType: "ProductVariant",
      entityId: variantId,
      after: JSON.stringify({ delta, reason, ref: ref ?? null, stockAfter: stockAfter ?? null }),
    },
  })
}

/** Remove stock for a sale. Returns false (and changes nothing) if not enough is left. */
export async function takeStock(db: Db, variantId: string, qty: number, reason: StockReason = "SALE", ref?: string): Promise<boolean> {
  if (qty <= 0) return true
  const r = await db.productVariant.updateMany({
    where: { id: variantId, stock: { gte: qty }, isArchived: false },
    data: { stock: { decrement: qty } },
  })
  if (r.count !== 1) return false
  await record(db, variantId, -qty, reason, ref)

  // Email the admin once, when this sale is the one that pushes the variant to the threshold or below.
  const v = await db.productVariant.findUnique({
    where: { id: variantId },
    select: { stock: true, sku: true, size: true, color: true, productId: true, product: { select: { name: true } } },
  })
  if (v && v.stock <= LOW_STOCK_THRESHOLD && v.stock + qty > LOW_STOCK_THRESHOLD) {
    sendAdminLowStockAlert({
      productName: v.product.name,
      sku: v.sku || "",
      size: v.size,
      color: v.color || "",
      stock: v.stock,
      productId: v.productId,
    }).catch(() => {})
  }
  return true
}

/** Add stock back (cancelled order, purchase receipt, return). */
export async function addStock(db: Db, variantId: string, qty: number, reason: StockReason, ref?: string): Promise<void> {
  if (qty <= 0) return
  const prev = await db.productVariant.findUnique({ where: { id: variantId }, select: { stock: true } })
  await db.productVariant.update({ where: { id: variantId }, data: { stock: { increment: qty } } })
  await record(db, variantId, qty, reason, ref)
  // back in stock → tell the customers waiting for it (not for cancellations of a sale we just made)
  if (prev && prev.stock === 0 && reason !== "SALE_CANCELLED") notifyStockAlerts(variantId).catch(() => {})
}

/** Set an absolute stock figure (admin counts it). Logs the difference. */
export async function setStock(db: Db, variantId: string, newStock: number, ref?: string): Promise<void> {
  const next = Math.max(0, Math.floor(newStock))
  const current = await db.productVariant.findUnique({ where: { id: variantId }, select: { stock: true } })
  if (!current || current.stock === next) return
  await db.productVariant.update({ where: { id: variantId }, data: { stock: next } })
  await record(db, variantId, next - current.stock, "MANUAL_ADJUSTMENT", ref, next)
}

/** Record a stock change that was already written elsewhere (e.g. a bulk edit). */
export async function logStockAdjustment(db: Db, variantId: string, before: number, after: number, ref?: string): Promise<void> {
  if (before === after) return
  await record(db, variantId, after - before, "MANUAL_ADJUSTMENT", ref, after)
}
