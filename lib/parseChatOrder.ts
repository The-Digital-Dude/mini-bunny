// Pulls an order out of a pasted Messenger or WhatsApp chat, in any order, on one line or many,
// in English, Banglish or Bangla. Rules only: staff check the result.
import { ALL_DISTRICTS, DISTRICTS_BY_DIVISION, getAreaSuggestions } from "./bangladeshAddress"

export type ChatOrder = {
  name: string; phone: string; address: string; district: string; division: string
  codes: { code: string; quantity: number }[]
  /** a delivery charge agreed in the chat (0 means free), or null if none was mentioned */
  deliveryCharge: number | null
}

const BANGLA_DISTRICTS: Record<string, string> = Object.fromEntries(
  `কুমিল্লা Cumilla|ফেনী Feni|ব্রাহ্মণবাড়িয়া Brahmanbaria|রাঙ্গামাটি Rangamati|রাঙামাটি Rangamati|নোয়াখালী Noakhali|চাঁদপুর Chandpur|লক্ষ্মীপুর Lakshmipur|চট্টগ্রাম Chattogram|কক্সবাজার Cox's_Bazar|খাগড়াছড়ি Khagrachhari|বান্দরবান Bandarban|সিরাজগঞ্জ Sirajganj|পাবনা Pabna|বগুড়া Bogura|রাজশাহী Rajshahi|নাটোর Natore|জয়পুরহাট Joypurhat|চাঁপাইনবাবগঞ্জ Chapainawabganj|নওগাঁ Naogaon|যশোর Jashore|সাতক্ষীরা Satkhira|মেহেরপুর Meherpur|নড়াইল Narail|চুয়াডাঙ্গা Chuadanga|কুষ্টিয়া Kushtia|মাগুরা Magura|খুলনা Khulna|বাগেরহাট Bagerhat|ঝিনাইদহ Jhenaidah|ঝালকাঠি Jhalakathi|পটুয়াখালী Patuakhali|পিরোজপুর Pirojpur|বরিশাল Barishal|ভোলা Bhola|বরগুনা Barguna|সিলেট Sylhet|মৌলভীবাজার Moulvibazar|হবিগঞ্জ Habiganj|সুনামগঞ্জ Sunamganj|নরসিংদী Narsingdi|গাজীপুর Gazipur|শরীয়তপুর Shariatpur|নারায়ণগঞ্জ Narayanganj|টাঙ্গাইল Tangail|কিশোরগঞ্জ Kishoreganj|মানিকগঞ্জ Manikganj|ঢাকা Dhaka|মুন্সিগঞ্জ Munshiganj|মুন্সীগঞ্জ Munshiganj|রাজবাড়ী Rajbari|মাদারীপুর Madaripur|গোপালগঞ্জ Gopalganj|ফরিদপুর Faridpur|পঞ্চগড় Panchagarh|দিনাজপুর Dinajpur|লালমনিরহাট Lalmonirhat|নীলফামারী Nilphamari|গাইবান্ধা Gaibandha|ঠাকুরগাঁও Thakurgaon|রংপুর Rangpur|কুড়িগ্রাম Kurigram|শেরপুর Sherpur|ময়মনসিংহ Mymensingh|জামালপুর Jamalpur|নেত্রকোণা Netrokona|নেত্রকোনা Netrokona`
    .split("|").map((pair) => { const [bn, en] = pair.split(" "); return [bn.normalize("NFC"), en.replace("_", " ")] }),
)
// well known Dhaka neighbourhoods people give without saying "Dhaka"
const DHAKA_BANGLA = "মিরপুর উত্তরা ধানমন্ডি ধানমন্ডী গুলশান বনানী মোহাম্মদপুর বাড্ডা রামপুরা যাত্রাবাড়ী বসুন্ধরা খিলগাঁও মতিঝিল ফার্মগেট তেজগাঁও শ্যামলী আজিমপুর লালবাগ মগবাজার পল্টন".normalize("NFC").split(" ")
const DHAKA_AREAS = ["mirpur", "uttara", "dhanmondi", "gulshan", "banani", "mohammadpur", "badda", "rampura", "jatrabari", "bashundhara", "khilgaon", "motijheel", "farmgate", "tejgaon", "shyamoli", "azimpur", "lalbagh", "mogbazar", "paltan"]
// spellings people type that differ from the address list
const ALIASES: Record<string, string> = { chittagong: "Chattogram", chattagram: "Chattogram", ctg: "Chattogram", barisal: "Barishal", bogra: "Bogura", comilla: "Cumilla", jessore: "Jashore", coxsbazar: "Cox's Bazar", "cox bazar": "Cox's Bazar", dacca: "Dhaka" }

const digits = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
const PHONE = /(?:\+?\s?88[\s-]?)?0[\s-]?1[\s-]?[3-9](?:[\s-]?\d){8}/g
const LABELS = {
  name: "customer name|full name|name|নাম(?!্বার)",
  phone: "phone number|mobile number|contact number|phone|mobile|number|contact|ফোন নাম্বার|ফোন নম্বর|মোবাইল নাম্বার|মোবাইল নম্বর|ফোন|মোবাইল|নাম্বার|নম্বর",
  address: "full address|delivery address|shipping address|address|location|সম্পূর্ণ ঠিকানা|ঠিকানা",
  code: "product code|product|code|প্রোডাক্ট কোড|প্রোডাক্ট|কোড",
}
// a label counts anywhere in a line, so long as it is followed by : - = or starts the line
const ANY_LABEL = new RegExp(`(^|[\\s,;|।])(${Object.values(LABELS).join("|")})\\s*(?:[:：=]|-(?!\\d))`.normalize("NFC"), "gi")
const START_LABEL = (kind: keyof typeof LABELS) => new RegExp(`^(?:${LABELS[kind]})(?:\\s*[:：=\\-]\\s*|\\s+)`.normalize("NFC"), "i")

const ADDRESS_WORDS = /\b(road|rd|house|block|sector|flat|floor|lane|thana|upazila|zila|district|bazar|bazaar|para|goli|gali|village|gram|post|sadar|more|mor|holding|ward|avenue|colony|market|school|college|hospital|masjid|mosjid|tower|plaza|bhaban|building)\b|রোড|বাড়ি|বাড়ী|বাসা|হাউস|ফ্ল্যাট|তলা|সেক্টর|ব্লক|থানা|উপজেলা|জেলা|বাজার|পাড়া|গ্রাম|পোস্ট|সদর|মোড়|গলি|লেন|মার্কেট|স্কুল|কলেজ|হাসপাতাল|মসজিদ|টাওয়ার|ভবন/i
const NOT_NAME = /^(hi|hello|hey|assalamu|salam|ok|okay|yes|no|please|plz|pls|vai|bhai|apu|sir|madam|thanks|thank|order|confirm|price|koto|ami|amar|eta|ekta|lagbe|chai|nibo|dibo|den|diben|ভাই|আপু|আসসালামু|সালাম|হ্যালো|অর্ডার|কনফার্ম|দাম|কত|আমি|আমার|এটা|একটা|লাগবে|চাই|নিবো|নিব|দিবেন|দেন|ধন্যবাদ)(?![\p{L}\p{M}])|(koto|lagbe|chai|korben|koren|diben|কত|লাগবে|চাই|করবেন|করেন|দিবেন)\s*[.?!।]*$/iu

const has = (text: string, word: string) => new RegExp(`(^|[^a-z])${word}([^a-z]|$)`).test(text)

function districtIn(s: string) {
  const low = s.toLowerCase()
  const hits: { district: string; at: number }[] = []
  for (const [bn, en] of Object.entries(BANGLA_DISTRICTS)) if (s.includes(bn)) hits.push({ district: en, at: s.lastIndexOf(bn) })
  for (const d of ALL_DISTRICTS) if (has(low, d.toLowerCase())) hits.push({ district: d, at: low.lastIndexOf(d.toLowerCase()) })
  for (const [typed, real] of Object.entries(ALIASES)) if (has(low, typed)) hits.push({ district: real, at: low.lastIndexOf(typed) })
  // the district is normally written last
  if (hits.length) return hits.sort((a, b) => b.at - a.at)[0].district
  return DHAKA_BANGLA.some((a) => s.includes(a)) || DHAKA_AREAS.some((a) => has(low, a)) ? "Dhaka" : ""
}

function isArea(s: string) {
  const low = s.toLowerCase()
  return ADDRESS_WORDS.test(s) || !!districtIn(s) || ALL_DISTRICTS.some((d) => getAreaSuggestions(d).some((a) => a.length > 3 && low === a.toLowerCase()))
}

export function parseChatOrder(text: string): ChatOrder {
  let all = digits(text.normalize("NFC")).replace(/^\s*\[[^\]]*\]\s*/gm, "")

  const found = all.match(PHONE)?.[0] ?? ""
  const phone = found.replace(/\D/g, "").replace(/^88/, "")
  all = all.replace(PHONE, "\n")

  let deliveryCharge: number | null = null
  const CHARGE = /(?:delivery|delevery|courier|shipping|ডেলিভারি|কুরিয়ার)\s*(?:charge|fee|চার্জ)?\s*(?:is|হবে)?\s*[:=\-]?\s*(free|ফ্রি|\d{1,4}(?!\d))\s*(?:tk|taka|bdt|৳|টাকা)?|\b(free|ফ্রি)\s*(?:home\s*)?(?:delivery|ডেলিভারি)/giu
  all = all.replace(CHARGE, (_m, value, free) => {
    const v = String(value ?? free)
    deliveryCharge = /free|ফ্রি/i.test(v) ? 0 : Number(v)
    return "\n"
  })

  const codes: ChatOrder["codes"] = []
  const QTY = /(?:\bx|×|\bqty\s*[:=]?)\s*(\d{1,2})(?!\d)|\b(\d{1,2})\s*(?:pcs?|pieces?|pics?)\b|(?<!\d)(\d{1,2})\s*(?:টা|টি|পিস)(?![\p{L}\p{M}])/iu
  all = all.split(/\n/).map((line) => {
    // "road 12" and "house 7" are addresses, not product codes
    const guarded = line.replace(/\b(road|house|block|sector|flat|floor|lane|ward|holding)\s*[-#:]?\s*\w+/gi, " ")
    const inLine = [...guarded.matchAll(/(?<![A-Za-z])([A-Za-z]{2,6})[\s-]?(\d{2,3})(?!\d)/g)].filter((m) => !/^(qty|pcs|tk|taka|bdt|age|size|no|rd|dhaka)$/i.test(m[1]) && !DHAKA_AREAS.includes(m[1].toLowerCase()))
    for (const m of inLine) {
      const code = (m[1] + m[2]).toUpperCase()
      // the quantity written just after this code, or anywhere on the line when it is the only one
      const q = (inLine.length === 1 ? line : line.slice(line.indexOf(m[0]) + m[0].length, line.indexOf(m[0]) + m[0].length + 12)).replace(m[0], " ").match(QTY)
      if (!codes.some((c) => c.code === code)) codes.push({ code, quantity: Math.max(1, Number(q?.[1] || q?.[2] || q?.[3]) || 1) })
    }
    let rest = line
    for (const m of inLine) rest = rest.replace(m[0], "\n")
    return inLine.length ? rest.replace(new RegExp(QTY, "giu"), "\n") : rest
  }).join("\n")

  // break the text into pieces, each starting at a label, comma or new line
  const pieces = all.replace(ANY_LABEL, "$1\n$2: ").split(/[\n,;|।]+/).map((p) => p.trim().replace(/^[\-–:.\s]+|[\-–:\s]+$/g, "")).filter((p) => p.length > 1)

  let name = ""
  const address: string[] = []
  const unknown: { text: string; at: number }[] = []
  let section: "" | "address" = ""
  pieces.forEach((piece, at) => {
    const label = (["name", "address", "phone", "code"] as const).find((k) => START_LABEL(k).test(piece) && /^[^:：=\-]{2,25}[:：=\-]/.test(piece))
    const value = label ? piece.replace(START_LABEL(label), "").trim() : piece
    // a label left behind once its number was taken out
    if (!label && new RegExp(`^(?:${LABELS.phone}|${LABELS.code})$`.normalize("NFC"), "i").test(value)) return
    if (label) section = label === "address" ? "address" : ""
    if (!value) return
    if (label === "name") name ||= value
    else if (label === "address") address[at] = value
    else if (label) return
    else if (NOT_NAME.test(value)) return
    else if (section === "address" || isArea(value)) address[at] = value
    else unknown.push({ text: value, at })
  })

  if (!name) {
    const i = unknown.findIndex((u) => !/[\d?!]/.test(u.text) && u.text.length <= 40 && u.text.split(/\s+/).length <= 4)
    if (i >= 0) name = unknown.splice(i, 1)[0].text
  }
  // pieces between two address pieces belong to the address too, as does a landmark just before them
  let first = address.findIndex(Boolean)
  for (let u = unknown.length - 1; u >= 0; u--) {
    if (unknown[u].at === first - 1 && unknown[u].text.split(/\s+/).length > 1) address[(first = unknown[u].at)] = unknown[u].text
  }
  for (const u of unknown) if (first >= 0 && u.at > first && u.at < address.length) address[u.at] = u.text
  // "Rahim Uddin House 12 Mirpur": the name runs into the address
  if (!name && first >= 0) {
    const lead = address[first].match(/^([^\d]{3,30}?)\s+(?=(?:house|road|flat|block|sector|village|বাসা|বাড়ি|রোড|গ্রাম)(?![a-z])|\d)/i)
    if (lead && !isArea(lead[1])) {
      name = lead[1].trim()
      address[first] = address[first].slice(lead[0].length)
    }
  }

  const joined = address.filter(Boolean).join(", ")
  const district = districtIn(joined || all)
  const division = Object.keys(DISTRICTS_BY_DIVISION).find((d) => DISTRICTS_BY_DIVISION[d].includes(district)) ?? ""
  return { name, phone, address: joined, district, division, codes, deliveryCharge }
}
