// Search titles and descriptions for products that have none of their own.

const plain = (html: string) =>
  html.replace(/<\/(p|li|h\d|div)>|<br\s*\/?>/gi, ". ").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ").replace(/\s+\./g, ".").replace(/\.{2,}/g, ".").trim()

/** Cut at a word, never mid-word, with no dangling punctuation. */
const cut = (s: string, max: number) => (s.length <= max ? s : s.slice(0, max + 1).replace(/\s+\S*$/, "").replace(/[\s,;:–—&(.-]+$/, ""))

/** At most 47 characters, because the site adds " | Mini Bunny". */
export function productSeoTitle(name: string) {
  const clean = name.replace(/\s+/g, " ").trim()
  const withPlace = `${clean} Price in BD`
  return withPlace.length <= 47 ? withPlace : cut(clean, 47)
}

/** The product's own words first, then how to buy. About 150 characters. */
export function productSeoDescription(p: { name: string; description?: string | null; short?: string | null }) {
  const own = plain(`${p.short || ""}. ${p.description || ""}`)
  const sentences: string[] = []
  for (const s of own.split(/(?<=[.!?])\s+/).map((x) => x.replace(/^[.\s]+|[.\s]+$/g, ""))) {
    if (!s || /choose your .*above/i.test(s) || sentences.some((x) => x.toLowerCase() === s.toLowerCase())) continue
    sentences.push(s)
  }
  if (!sentences.length) sentences.push(p.name)
  const ending = " Order online in Bangladesh, cash on delivery."
  let text = ""
  for (const s of sentences) {
    const next = `${text}${text ? " " : ""}${s}.`
    if (next.length + ending.length > 158) break
    text = next
  }
  return (text || `${cut(sentences[0], 158 - ending.length - 1)}.`) + ending
}
