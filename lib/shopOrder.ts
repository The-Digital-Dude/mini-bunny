import prisma from "@/lib/prisma"

/** Products the owner put first on the shop and category pages. */
export async function getShopOrder(): Promise<string[]> {
  const row = await prisma.setting.findUnique({ where: { key: "shop_order" } }).catch(() => null)
  try {
    const ids = JSON.parse(row?.value || "[]")
    return Array.isArray(ids) ? ids.filter((x) => typeof x === "string") : []
  } catch {
    return []
  }
}
