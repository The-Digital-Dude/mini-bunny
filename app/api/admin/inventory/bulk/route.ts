import { withStoreRevalidate } from "@/lib/revalidateStore"
import { logStockAdjustment } from "@/lib/stock"
import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { settlePrices } from "@/lib/prices"
import { requireAdmin } from "@/lib/adminAuth"
import { notifyStockAlerts } from "@/lib/stockAlert"

// PATCH body: { updates: [{ variantId, stock?, price?, comparePrice?, costPrice?, sku? }] }
async function PATCH_handler(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const { updates } = await req.json()
    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json({ error: "updates array required" }, { status: 400 })
    }

    // Fetch current stock levels to detect 0→positive transitions
    const currentVariants = await prisma.productVariant.findMany({
      where: { id: { in: updates.map((u: any) => u.variantId) } },
      select: { id: true, stock: true, productId: true },
    })
    const currentStockMap = Object.fromEntries(currentVariants.map((v) => [v.id, v.stock]))

    const results = await Promise.allSettled(
      updates.map(
        ({
          variantId,
          stock,
          price,
          comparePrice,
          costPrice,
          sku,
        }: {
          variantId: string
          stock?: number
          price?: number | null
          comparePrice?: number | null
          costPrice?: number
          sku?: string
        }) =>
          prisma.productVariant.update({
            where: { id: variantId },
            data: {
              ...(stock !== undefined ? { stock: Math.max(0, Math.floor(stock)) } : {}),
              ...(price !== undefined ? { price: price && price > 0 ? price : null } : {}),
              ...(comparePrice !== undefined ? { comparePrice: comparePrice && comparePrice > 0 ? comparePrice : null } : {}),
              ...(costPrice !== undefined ? { costPrice: Math.max(0, costPrice) } : {}),
              ...(sku !== undefined && sku.trim() ? { sku: sku.trim().toUpperCase() } : {}),
            },
          })
      )
    )

    // prices: one rule for every screen
    for (const productId of new Set(currentVariants.map((v) => v.productId))) {
      const cleared = updates.some((u: any) => u.comparePrice !== undefined && !u.comparePrice && currentVariants.some((v) => v.id === u.variantId && v.productId === productId))
      // clearing the regular price of an only size clears the product's too
      if (cleared && (await prisma.productVariant.count({ where: { productId } })) === 1) await prisma.product.update({ where: { id: productId }, data: { comparePrice: null } })
      await settlePrices(prisma, productId)
    }

    // Record each manual stock change in the movement log
    for (let i = 0; i < updates.length; i++) {
      const { variantId, stock } = updates[i] as { variantId: string; stock?: number }
      if (stock !== undefined && results[i]?.status === "fulfilled") {
        await logStockAdjustment(prisma, variantId, currentStockMap[variantId] ?? 0, Math.max(0, Math.floor(stock)), "bulk-edit").catch(() => {})
      }
    }

    // Notify back-in-stock subscribers for variants that just came back in stock
    for (const update of updates) {
      const { variantId, stock } = update as { variantId: string; stock?: number }
      if (stock !== undefined && stock > 0 && (currentStockMap[variantId] ?? 0) === 0) {
        notifyStockAlerts(variantId).catch(() => {})
      }
    }

    const succeeded = results.filter((r) => r.status === "fulfilled").length
    const failed = results.filter((r) => r.status === "rejected").length

    return NextResponse.json({ succeeded, failed })
  } catch (err: any) {
    console.error("Bulk inventory update error:", err)
    return NextResponse.json({ error: err.message || "Failed to update inventory" }, { status: 500 })
  }
}

export const PATCH = withStoreRevalidate(PATCH_handler)
