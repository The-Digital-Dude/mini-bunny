import prisma from "@/lib/prisma"
import { alternatives, searchWords } from "@/lib/searchWords"

/** Edits needed to turn one word into the other, giving up past `max`. */
function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  let before = row
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    // two letters typed the wrong way round count as one slip
    for (let j = 2; j <= b.length && i > 1; j++) if (a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1)
    before = row
    row = next
  }
  return row[b.length]
}

/** Ids of live products matching what was typed, best first. */
export async function searchProductIds(q: string): Promise<string[]> {
  const words = searchWords(q)
  if (!words.length) return []
  const products = await prisma.product.findMany({
    where: { isActive: true },
    select: { id: true, name: true, tags: true, description: true, category: { select: { name: true } }, variants: { select: { sku: true } } },
    orderBy: { createdAt: "desc" },
  })

  const scored = products.map((p) => {
    const title = `${p.name} ${p.category?.name ?? ""} ${p.variants.map((v) => v.sku).join(" ")}`.toLowerCase()
    const rest = `${p.tags ?? ""} ${p.description ?? ""}`.toLowerCase().replace(/<[^>]*>/g, " ")
    const titleWords = title.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)
    let score = 0
    let matched = 0
    for (const word of words) {
      const alts = alternatives(word)
      let best = 0
      if (alts.some((a) => title.includes(a))) best = 3
      else if (alts.some((a) => rest.includes(a))) best = 1
      // a slip of the finger: one wrong letter, two in a long word
      else if (alts.some((a) => a.length >= 4 && titleWords.some((t) => distance(a, t, a.length >= 7 ? 2 : 1) <= (a.length >= 7 ? 2 : 1)))) best = 2
      if (best) matched++
      // what the thing is (its category) counts for more than a passing mention
      if (alts.some((a) => p.category?.name.toLowerCase().includes(a))) best += 2
      score += best
    }
    return { id: p.id, score, matched }
  })

  // every word if anything has them all, otherwise whatever matches most
  const most = Math.max(0, ...scored.map((s) => s.matched))
  return most ? scored.filter((s) => s.matched === most).sort((a, b) => b.score - a.score).map((s) => s.id) : []
}
