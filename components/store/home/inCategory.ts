/** A category (or subcategory) by slug, with its products. Shared by the server page and the live preview. */
export function categoryFinder(categories: any[], products: any[]) {
  return (slug: string) => {
    for (const root of categories) {
      const match = root.slug === slug ? root : root.children.find((c: any) => c.slug === slug)
      if (!match) continue
      const ids = new Set([match.id, ...(match === root ? root.children.map((c: any) => c.id) : [])])
      return { category: match, products: products.filter((p) => ids.has(p.categoryId)) }
    }
    return null
  }
}
