import prisma from "@/lib/prisma"

/** A published admin page with this slug replaces the built-in text. */
export async function getPageOverride(slug: string) {
  const page = await prisma.page.findUnique({ where: { slug } }).catch(() => null)
  return page?.isPublished ? page : null
}

export async function getSupport() {
  const rows = await prisma.setting.findMany({ where: { key: { in: ["support_email", "support_phone", "free_shipping_above"] } } }).catch(() => [])
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  return { email: map.support_email || "", phone: map.support_phone || "", freeAbove: Number(map.free_shipping_above) || 0 }
}
