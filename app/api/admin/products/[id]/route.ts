import { NextResponse } from "next/server"
import { notifyPriceDrop } from "@/lib/priceDrop"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { settlePrices } from "@/lib/prices"
import { removeProduct, removeVariant } from "@/lib/removeProduct"
import { logAudit } from "@/lib/auditLog"
import { requireAdmin } from "@/lib/adminAuth"
import { notifyStockAlerts } from "@/lib/stockAlert"
import { sendAdminLowStockAlert } from "@/lib/email"

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: true,
      },
    })
    if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 })
    return NextResponse.json(product)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const body = await req.json()
    const { name, slug, description, price, comparePrice, categoryId, tags, isActive, isFeatured, seoTitle, seoDescription, seoKeywords, videoUrl, sizeChartImage, images, variants } = body

    const before = await prisma.product.findUnique({ where: { id }, select: { price: true, comparePrice: true } })

    // Update product fields
    const product = await prisma.product.update({
      where: { id },
      data: { name, slug, description, price, comparePrice: comparePrice ? Number(comparePrice) : null, categoryId, tags, isActive, isFeatured, seoTitle: seoTitle || null, seoDescription: seoDescription || null, seoKeywords: seoKeywords || null, videoUrl: videoUrl || null, sizeChartImage: sizeChartImage || null },
    })

    // Tell wishlist customers when the price goes down (fire-and-forget)
    if (before) notifyPriceDrop(id, Number(before.price), Number(product.price)).catch(() => {})

    // Sync images: delete old, recreate
    if (Array.isArray(images)) {
      await prisma.productImage.deleteMany({ where: { productId: id } })
      if (images.length > 0) {
        await prisma.productImage.createMany({
          data: images.map((img: any, i: number) => ({
            productId: id,
            url: img.url,
            alt: img.alt || "",
            sortOrder: i,
          })),
        })
      }
    }

    // Sync variants if provided: update existing, create new, remove deleted
    if (Array.isArray(variants)) {
      const variantIds = variants.filter((v: any) => v.id).map((v: any) => v.id)
      const existing = await prisma.productVariant.findMany({ where: { productId: id }, select: { id: true, stock: true } })
      const currentStockMap = Object.fromEntries(existing.map((v) => [v.id, v.stock]))
      const ts = Date.now()
      const num = (x: any) => (x === "" || x === null || x === undefined || Number(x) === 0 ? null : Number(x))

      for (const [i, v] of variants.entries()) {
        const data = {
          size: v.size,
          color: v.color,
          colorHex: v.colorHex || null,
          stock: Number(v.stock) || 0,
          price: num(v.price),
          comparePrice: num(v.comparePrice),
        }
        if (v.id && currentStockMap[v.id] !== undefined) {
          const prevStock = currentStockMap[v.id] ?? 0
          await prisma.productVariant.update({
            where: { id: v.id },
            data: { ...data, ...(v.sku?.trim() ? { sku: v.sku.trim() } : {}) },
          })
          if (data.stock > 0 && prevStock === 0) notifyStockAlerts(v.id).catch(() => {})
          if (data.stock > 0 && data.stock <= 5 && prevStock > 5) {
            sendAdminLowStockAlert({
              productName: product.name,
              sku: v.sku || v.id,
              size: v.size,
              color: v.color,
              stock: data.stock,
              productId: id,
            }).catch(() => {})
          }
        } else {
          await prisma.productVariant.create({
            data: {
              ...data,
              productId: id,
              sku: v.sku?.trim() || `${product.slug}-${v.size || "OS"}-${v.color || "DEF"}-${ts}-${i}`.toUpperCase().replace(/\s+/g, "-"),
            },
          })
        }
      }

      // removed sizes are erased, or hidden for good if past orders use them
      for (const v of existing.filter((v) => !variantIds.includes(v.id))) await removeVariant(v.id)
    }

    revalidatePath("/", "layout")
    revalidatePath("/shop")
    revalidatePath("/shop/[slug]", "page")
    revalidatePath(`/shop/${product.slug}`)
    await settlePrices(prisma, id, before ?? undefined)

    return NextResponse.json(product)
  } catch (error: any) {
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Slug or SKU already exists. Please use a unique value." }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  const { id } = await params
  try {
    const result = await removeProduct(id)
    await logAudit({ action: "product.deleted", entityType: "Product", entityId: id, after: { result } })
    revalidatePath("/", "layout")
    return NextResponse.json({ success: true, result })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
