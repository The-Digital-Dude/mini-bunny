// Pulls an order out of a pasted Messenger or WhatsApp chat. Rules only: staff check the result.
import { ALL_DISTRICTS, DISTRICTS_BY_DIVISION } from "./bangladeshAddress"

export type ChatOrder = { name: string; phone: string; address: string; district: string; division: string; codes: { code: string; quantity: number }[] }

const BANGLA_DISTRICTS: Record<string, string> = {
  "ঢাকা": "Dhaka", "চট্টগ্রাম": "Chattogram", "রাজশাহী": "Rajshahi", "খুলনা": "Khulna", "বরিশাল": "Barishal", "সিলেট": "Sylhet",
  "রংপুর": "Rangpur", "ময়মনসিংহ": "Mymensingh", "গাজীপুর": "Gazipur", "নারায়ণগঞ্জ": "Narayanganj", "কুমিল্লা": "Comilla", "বগুড়া": "Bogura",
}
// spellings people type that differ from the address list
const ALIASES: Record<string, string> = { chittagong: "chattogram", chattagram: "chittagong", barisal: "barishal", bogra: "bogura", comilla: "cumilla", cumilla: "comilla", jessore: "jashore" }

const digits = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
const PHONE = /(?:\+?88[\s-]?)?0[\s-]?1[\s-]?[3-9](?:[\s-]?\d){8}/
const LABEL = /^\s*(name|নাম|phone|mobile|number|ফোন|মোবাইল|নাম্বার|address|ঠিকানা|code|product|কোড)\s*[:：\-=]\s*/i

export function parseChatOrder(text: string): ChatOrder {
  const lines = digits(text).split(/\r?\n/).map((l) => l.replace(/^\[[^\]]*\]\s*/, "").trim()).filter(Boolean)
  const labelled: Record<string, string> = {}
  for (const l of lines) {
    const m = l.match(LABEL)
    if (!m) continue
    const k = m[1].toLowerCase()
    const kind = /name|নাম$/.test(k) && k !== "নাম্বার" ? "name" : /address|ঠিকানা/.test(k) ? "address" : ""
    if (kind) labelled[kind] = l.slice(m[0].length).trim()
  }

  const joined = lines.join("\n")
  const found = joined.match(PHONE)?.[0] ?? ""
  const phone = found.replace(/\D/g, "").replace(/^88/, "")

  const codes: ChatOrder["codes"] = []
  for (const l of lines) {
    if (/^\s*(address|ঠিকানা)/i.test(l)) continue
    // "road 12" and "house 7" are addresses, not product codes
    const clean = l.replace(PHONE, " ").replace(/\b(road|house|block|sector|flat|floor|lane|ward|holding)\s*[-#:]?\s*\w+/gi, " ")
    const qty = clean.match(/(?:\bx|×|\bqty\s*[:=]?)\s*(\d{1,2})\b|\b(\d{1,2})\s*(?:pcs?|piece|pics?)\b|(\d{1,2})\s*(?:টা|টি|পিস)/i)
    for (const m of clean.matchAll(/\b([A-Za-z]{2,6})[\s-]?(\d{2,3})\b/g)) {
      if (/^(qty|pcs|tk|taka|bdt|age|size)$/i.test(m[1])) continue
      const code = (m[1] + m[2]).toUpperCase()
      if (!codes.some((c) => c.code === code)) codes.push({ code, quantity: Math.max(1, Number(qty?.[1] || qty?.[2] || qty?.[3]) || 1) })
    }
  }

  const districtIn = (s: string) => {
    const low = s.toLowerCase()
    const has = (d: string) => new RegExp(`(^|[^a-z])${d.toLowerCase().replace(/[^a-z]/g, ".?")}([^a-z]|$)`).test(low)
    for (const [bn, en] of Object.entries(BANGLA_DISTRICTS)) if (s.includes(bn)) return ALL_DISTRICTS.find((d) => d === en || d.toLowerCase() === ALIASES[en.toLowerCase()]) ?? ""
    // the district is normally written last
    const hits = ALL_DISTRICTS.filter((d) => has(d) || Object.entries(ALIASES).some(([typed, real]) => real === d.toLowerCase() && has(typed)))
    return hits.sort((a, b) => low.lastIndexOf(b.toLowerCase()) - low.lastIndexOf(a.toLowerCase()))[0] ?? ""
  }

  const plain = lines.filter((l) => !PHONE.test(l) && !LABEL.test(l))
  const looksLikeAddress = (l: string) => !!districtIn(l) || /road|house|block|sector|flat|thana|bazar|para|goli|রোড|বাসা|থানা|বাজার|পাড়া|গ্রাম/i.test(l)
  const address = labelled.address || plain.filter(looksLikeAddress).join(", ")
  const name = labelled.name || plain.find((l) => !looksLikeAddress(l) && !/[\d?!:]/.test(l) && l.length <= 30 && l.split(/\s+/).length <= 4 && !/^(hi|hello|assalamu|ok|yes|please|plz|vai|apu|ভাই|আপু|আসসালামু)/i.test(l)) || ""

  const district = districtIn(address || joined)
  const division = Object.keys(DISTRICTS_BY_DIVISION).find((d) => DISTRICTS_BY_DIVISION[d].includes(district)) ?? ""
  return { name, phone, address, district, division, codes }
}
