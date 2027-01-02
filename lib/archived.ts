/**
 * A size that was removed but is in past orders is kept, marked isArchived, so those
 * orders still work. Every list of sizes or products leaves it out here, in one place.
 * Looking one up by id, or through an old order line, still finds it.
 */
const live = { isArchived: false }
const gone = { variants: { every: { isArchived: true }, some: {} } }
const LISTS = new Set(["findMany", "findFirst", "findFirstOrThrow", "count", "aggregate", "groupBy"])

function insideIncludes(args: any): any {
  if (!args || typeof args !== "object") return args
  const out: any = { ...args }
  for (const key of ["include", "select"]) {
    if (!out[key]) continue
    out[key] = Object.fromEntries(
      Object.entries(out[key]).map(([name, value]) => {
        if (name === "_count" || !value) return [name, value]
        const inner: any = insideIncludes(value === true ? {} : value)
        if (name === "variants") return [name, { ...inner, where: inner.where ? { AND: [inner.where, live] } : live }]
        return [name, value === true ? true : inner]
      })
    )
  }
  return out
}

export function hideArchived(model: string | undefined, operation: string, args: any): any {
  // raw SQL has no model; copying its query object would empty it
  if (!model) return args
  const next = insideIncludes(args)
  if (!LISTS.has(operation)) return next
  if (model === "ProductVariant") return { ...next, where: next?.where ? { AND: [next.where, live] } : live }
  if (model === "Product") return { ...next, where: next?.where ? { AND: [next.where, { NOT: gone }] } : { NOT: gone } }
  return next
}
