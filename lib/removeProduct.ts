import prisma from "@/lib/prisma"

const tag = (id: string) => `~removed-${id.slice(-8)}`

/** Erases a size, or hides it for good when past orders or purchases point at it. */
export async function removeVariant(id: string): Promise<"erased" | "archived"> {
  try {
    await prisma.productVariant.delete({ where: { id } })
    return "erased"
  } catch (e: any) {
    if (e.code !== "P2003") throw e
  }
  const v = await prisma.productVariant.findUnique({ where: { id }, select: { sku: true, isArchived: true } })
  // the code is freed so a new size can use it
  if (v && !v.isArchived) await prisma.productVariant.update({ where: { id }, data: { isArchived: true, stock: 0, sku: v.sku + tag(id) } })
  return "archived"
}

/** Erases a product, or hides it everywhere when it is in past orders. */
export async function removeProduct(id: string): Promise<"erased" | "archived"> {
  try {
    await prisma.product.delete({ where: { id } })
    return "erased"
  } catch (e: any) {
    if (e.code !== "P2003") throw e
  }
  const p = await prisma.product.findUnique({ where: { id }, select: { slug: true, variants: { select: { id: true, sku: true } } } })
  if (!p) return "erased"
  await prisma.$transaction([
    ...p.variants.map((v) => prisma.productVariant.update({ where: { id: v.id }, data: { isArchived: true, stock: 0, sku: v.sku + tag(v.id) } })),
    prisma.wishlistItem.deleteMany({ where: { productId: id } }),
    prisma.product.update({ where: { id }, data: { isActive: false, isFeatured: false, bundleId: null, slug: p.slug + tag(id) } }),
  ])
  return "archived"
}
