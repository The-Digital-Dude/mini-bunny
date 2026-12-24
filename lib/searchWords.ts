// What shoppers type (Banglish, Bangla, common spellings) and the word the catalogue uses.
const GROUPS: [string, string][] = [
  ["shoe", "juta jutta joota shu jootha জুতা জুতো"],
  ["dress", "jama jamma kapor kapor-chopor poshak ড্রেস জামা কাপড় পোশাক"],
  ["cap", "tupi topi toopi hat টুপি ক্যাপ"],
  ["sunglasses", "chosma chashma chasma choshma goggles sunglass চশমা সানগ্লাস"],
  ["bottle", "bottol botol feeder fider fidar ফিডার বোতল"],
  ["nipple", "nipol nippol নিপল"],
  ["pacifier", "chusni chushni soother চুষনি"],
  ["toy", "khelna khelona খেলনা"],
  ["pillow", "balish বালিশ"],
  ["mask", "mask musk মাস্ক"],
  ["gloves", "glove mouja-hat হাতমোজা গ্লাভস"],
  ["socks", "moja mouja মোজা"],
  ["bag", "beg bag ব্যাগ"],
  ["lotion", "losion lotion cream krim লোশন ক্রিম"],
  ["shampoo", "shampu শ্যাম্পু"],
  ["soap", "saban shaban সাবান"],
  ["toothbrush", "brush brash ব্রাশ"],
  ["diaper", "daiper daipar dayper pampers pamper ডায়াপার"],
  ["belt", "belt bel্ট বেল্ট"],
  ["chair", "cheyar chear চেয়ার"],
  ["cradle", "dolna dolona দোলনা"],
  ["stroller", "pram gari গাড়ি প্রাম"],
  ["carrier", "kangaroo ক্যারিয়ার"],
  ["swaddle", "katha kantha kambol কাঁথা কম্বল"],
  ["towel", "toyale tawal তোয়ালে"],
  ["mat", "madur ম্যাট"],
  ["pool", "pul পুল"],
  ["potty", "toilet comode commode পটি টয়লেট"],
  ["gift", "upohar uphar উপহার গিফট"],
  ["winter", "shit sheet-er শীত শীতের"],
  ["rattle", "jhunjhuni ঝুনঝুনি"],
]
const WORD = new Map(GROUPS.flatMap(([english, others]) => others.split(" ").map((w) => [w, english] as const)))

// words people add that say nothing about the product
const FILLER = new Set("lagbe chai ache acche ase er ar jonno jonne dorkar nibo dam koto price for the a of লাগবে চাই আছে জন্য দাম কত এর".split(" "))

export const searchWords = (q: string) =>
  q.toLowerCase().normalize("NFC").split(/[^\p{L}\p{M}\p{N}-]+/u).filter((w) => w && !FILLER.has(w))

/** The typed word and, if we know it, the catalogue's word for it. */
export const alternatives = (word: string) => [word, ...(WORD.has(word) ? [WORD.get(word)!] : [])]
