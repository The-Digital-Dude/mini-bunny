// Which ages a product suits, read from what is written on it ("6 months and above", "Age 3–8 years").

export const AGE_BANDS = [
  { code: "0-6m", label: "0–6 months", min: 0, max: 6 },
  { code: "6-12m", label: "6–12 months", min: 6, max: 12 },
  { code: "1-2y", label: "1–2 years", min: 12, max: 24 },
  { code: "2-3y", label: "2–3 years", min: 24, max: 36 },
  { code: "3-5y", label: "3–5 years", min: 36, max: 60 },
  { code: "5-8y", label: "5–8 years", min: 60, max: 96 },
]

const RANGE = /(\d{1,2})\s*(months?|m\b|years?|yrs?|y\b)?\s*(?:–|—|-|\bto\b)\s*(\d{1,2})\s*(months?|years?|yrs?)/i
const FROM = /(\d{1,2})\s*(months?|m|years?|yrs?)?\s*(\+|(?:and|&)\s*(?:above|up|older))/i
const inMonths = (n: string, unit: string) => Number(n) * (/^y/i.test(unit) ? 12 : 1)

export type AgeText = { name: string; tags?: string | null; description?: string | null; category?: { slug?: string | null } | null }

/** [youngest, oldest) in months, or null when nothing says. */
export function ageRange(p: AgeText): [number, number] | null {
  const text = `${p.name} ${p.tags ?? ""} ${p.description ?? ""}`.replace(/<[^>]*>/g, " ")
  if (/\ball ages\b/i.test(text)) return [0, 96]
  const r = text.match(RANGE)
  if (r) return [inMonths(r[1], r[2] || r[4]), inMonths(r[3], r[4])]
  const f = text.match(FROM)
  if (f && f[2]) return [inMonths(f[1], f[2]), 96]
  if (/\bnewborn\b/i.test(text) || p.category?.slug === "newborn-universe") return [0, 12]
  return null
}

export function ageBands(p: AgeText): string[] {
  const range = ageRange(p)
  return range ? AGE_BANDS.filter((b) => range[0] < b.max && range[1] > b.min).map((b) => b.code) : []
}

export const monthsOld = (birthday: Date | string) => Math.max(0, Math.floor((Date.now() - new Date(birthday).getTime()) / (30.4375 * 86_400_000)))

export const bandForMonths = (months: number) => AGE_BANDS.find((b) => months < b.max) ?? AGE_BANDS[AGE_BANDS.length - 1]
