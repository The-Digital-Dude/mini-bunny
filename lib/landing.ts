// Single product landing pages, built in Admin → Website → Landing pages. Each page is JSON in
// the settings table under `landing:<slug>`. Safe to import on the client.

import type { Field } from "@/lib/siteContent"

const t = (key: string, label: string): Field => ({ key, label, type: "text" })
const area = (key: string, label: string): Field => ({ key, label, type: "textarea" })
const img = (key: string, label: string): Field => ({ key, label, type: "image" })
const color = (key: string, label: string): Field => ({ key, label, type: "color" })
const pick = (key: string, label: string, options: string[]): Field => ({ key, label, type: "select", options })
const list = (key: string, label: string, item: Field[]): Field => ({ key, label, type: "list", item })

export const ICONS = ["Check", "Truck", "Shield", "Heart", "Star", "Gift", "Leaf", "Baby", "Clock", "Refresh", "Money", "Phone"]

type Kind = { label: string; group: string; fields: Field[]; start?: any }
export const SECTION_KINDS: Record<string, Kind> = {
  hero: { group: "Selling", label: "Hero (headline, video, pictures)", fields: [t("headline", "Headline"), area("sub", "Text under it"), t("video", "Video link (YouTube, Facebook or .mp4)"), list("images", "Pictures (empty shows the product's pictures)", [img("image", "Picture")])] },
  benefits: { group: "Selling", label: "Benefits", fields: [t("heading", "Heading"), list("items", "Benefits", [t("title", "Benefit"), area("text", "Short explanation")])] },
  reviews: { group: "Selling", label: "Customer reviews", fields: [t("heading", "Heading"), list("items", "Reviews (only real ones)", [img("image", "Screenshot or photo"), t("name", "Name"), area("text", "What they said")])] },
  faq: { group: "Selling", label: "Questions and answers", fields: [t("heading", "Heading"), list("items", "Questions", [t("q", "Question"), area("a", "Answer")])] },
  trust: { group: "Selling", label: "Promises", fields: [list("items", "Promises", [t("title", "Title"), t("text", "Small text")])] },
  urgency: { group: "Selling", label: "Offer countdown and low stock", fields: [t("text", "Line above the countdown"), { key: "ends", label: "Offer really ends at (Bangladesh time)", type: "datetime" }, t("stockBelow", "Show 'only N left' when stock is this or lower")] },

  slider: { group: "Visual", label: "Picture slider", fields: [t("heading", "Heading"), list("images", "Pictures", [img("image", "Picture"), t("caption", "Caption")])] },
  reels: { group: "Visual", label: "Short videos", fields: [t("heading", "Heading"), list("items", "Videos (YouTube Shorts or .mp4 links)", [t("url", "Video link")])] },
  beforeAfter: { group: "Visual", label: "Before and after", fields: [t("heading", "Heading"), img("before", "Before picture"), img("after", "After picture (same size)")] },
  imageText: { group: "Visual", label: "Picture with text", fields: [img("image", "Picture"), t("heading", "Heading"), area("text", "Text"), pick("side", "Picture on the", ["Left", "Right"])] },

  compare: { group: "Comparison", label: "Ours vs others table", fields: [t("heading", "Heading"), t("ours", "Our column name"), t("theirs", "Other column name"), list("rows", "Rows", [t("point", "Point"), t("ours", "Ours (yes, no or words)"), t("theirs", "Others (yes, no or words)")])] },
  specs: { group: "Comparison", label: "Size chart or specifications", fields: [t("heading", "Heading"), area("table", "One row per line, columns separated by |")] },
  box: { group: "Comparison", label: "What is in the box", fields: [t("heading", "Heading"), list("items", "Items", [img("image", "Picture"), t("title", "Item")])] },
  features: { group: "Comparison", label: "Features with icons", fields: [t("heading", "Heading"), list("items", "Features", [pick("icon", "Icon", ICONS), t("title", "Title"), t("text", "Small text")])] },
  details: { group: "Comparison", label: "Details and how to use", fields: [t("heading", "Heading"), area("text", "Text (one point per line)"), img("image", "Picture")] },

  steps: { group: "Ordering", label: "How to order", fields: [t("heading", "Heading"), list("items", "Steps", [t("title", "Step"), t("text", "Explanation")])] },
  delivery: { group: "Ordering", label: "Delivery times and charges", fields: [t("heading", "Heading"), list("rows", "Areas", [t("area", "Area"), t("time", "Time"), t("charge", "Charge")])] },
  button: { group: "Ordering", label: "Order button", fields: [t("text", "Button text"), t("note", "Small line under it")] },
  callStrip: { group: "Ordering", label: "Call us strip", fields: [t("heading", "Line"), t("phone", "Phone number")] },

  heading: { group: "Design blocks", label: "Heading", fields: [t("text", "Heading"), area("sub", "Line under it")] },
  text: { group: "Design blocks", label: "Text", fields: [area("text", "Text"), pick("align", "Align", ["Left", "Center"])] },
  image: { group: "Design blocks", label: "Picture", fields: [img("image", "Picture"), t("link", "Opens this link (optional)")] },
  columns: { group: "Design blocks", label: "Columns", fields: [pick("count", "Columns", ["2", "3"]), list("items", "Boxes", [img("image", "Picture"), t("title", "Title"), area("text", "Text")])] },
  divider: { group: "Design blocks", label: "Line", fields: [] },
  spacer: { group: "Design blocks", label: "Empty space", fields: [pick("size", "Height", ["Small", "Medium", "Large"])] },
}

/** Every section also has these. */
export const STYLE_FIELDS: Field[] = [color("_bg", "Background"), color("_color", "Text colour"), pick("_pad", "Space inside", ["None", "Small", "Large"]), pick("_show", "Show on", ["All screens", "Phones only", "Computers only"])]

export const FONTS: Record<string, string> = { "Shop font": "", Hind: "hind", "Baloo": "baloo", Poppins: "poppins", Nunito: "nunito", Playfair: "playfair" }

export const DESIGN_FIELDS: Field[] = [
  color("accent", "Button and price colour"), color("bg", "Page background"), color("ink", "Heading and text colour"),
  pick("font", "Font", Object.keys(FONTS)), pick("corners", "Corners", ["Round", "Soft", "Square"]), pick("width", "Page width", ["Narrow", "Wide"]),
]

export const SETTING_FIELDS: Field[] = [
  t("title", "Page name"),
  { key: "productId", label: "Product being sold", type: "product" },
  pick("published", "Status", ["Draft", "Live"]),
  pick("lang", "Language of buttons and form", ["Bangla", "English"]),
  pick("menu", "Shop menu and footer", ["Hide", "Show"]),
  t("phone", "Call button number (empty hides it)"),
  t("whatsapp", "WhatsApp number (empty hides it)"),
]

export const OFFER_FIELDS: Field[] = [
  list("offers", "Quantity offers (empty sells one at the product price)", [t("qty", "How many pieces"), t("price", "Total price ৳"), t("label", "Name, such as Buy 2 and save"), pick("delivery", "Delivery", ["Charged", "Free"]), pick("best", "Highlight as best", ["No", "Yes"])]),
  list("extras", "More products the buyer can tick", [{ key: "productId", label: "Product", type: "product" }, t("price", "Price on this page ৳ (empty uses shop price)")]),
  { key: "bumpId", label: "Order bump: extra item to tick", type: "product" }, t("bumpPrice", "Order bump price ৳"), t("bumpText", "Order bump line"),
  t("freeOver", "Free delivery when the items reach ৳ (shows a progress bar)"),
  pick("coupons", "Coupon box on the form", ["No", "Yes"]),
  { key: "upsellId", label: "Thank-you offer: product to add after ordering", type: "product" }, t("upsellPrice", "Thank-you offer price ৳"), t("upsellText", "Thank-you offer line"),
]

export const FORM_FIELDS: Field[] = [
  t("button", "Order button text"), t("formTitle", "Form heading"), t("confirmText", "Confirm button text"),
  t("nameLabel", "Name box label"), t("addressLabel", "Address box label"),
  pick("noteField", "Note box", ["No", "Yes"]),
  area("times", "Delivery time choices, one per line (empty hides)"),
  pick("advance", "Advance payment before delivery", ["None", "Delivery charge", "Fixed amount"]), t("advanceAmount", "Fixed advance ৳"),
  pick("guard", "Numbers that often refuse parcels", ["Accept", "Ask delivery charge first", "Block"]),
  pick("repeat", "Same number ordering again within a day", ["Allow", "Block"]),
]

export const POPUP_FIELDS: Field[] = [
  pick("popups", "Recent order pop-ups (real orders, district only)", ["Off", "On"]),
  pick("exit", "Offer when the visitor is leaving", ["Off", "Free delivery", "Money off"]), t("exitAmount", "Money off ৳"), t("exitText", "Exit offer line"),
  list("variants", "Headline for a particular ad (matches utm_campaign or utm_content)", [t("match", "Campaign or content name"), t("headline", "Headline"), t("sub", "Text under it"), img("image", "Picture")]),
]

export type Offer = { qty: number; price: number; label: string; freeDelivery: boolean; best: boolean }
export type Section = { id: string; type: string; props: any }
const TEXT_KEYS = ["title", "productId", "published", "lang", "menu", "phone", "whatsapp", "testWith", "accent", "bg", "ink", "font", "corners", "width", "bumpId", "bumpPrice", "bumpText", "freeOver", "coupons", "upsellId", "upsellPrice", "upsellText", "button", "formTitle", "confirmText", "nameLabel", "addressLabel", "noteField", "times", "advance", "advanceAmount", "guard", "repeat", "popups", "exit", "exitAmount", "exitText"] as const
export type Landing = Record<(typeof TEXT_KEYS)[number], string> & { offers: any[]; extras: any[]; variants: any[]; sections: Section[] }

export const LANDING_PREFIX = "landing:"
export const validSlug = (s: string) => /^[a-z0-9][a-z0-9-]{1,60}$/.test(s)
export const refFor = (slug: string) => `lp:${slug}`

export const newSection = (type: string, props: any = {}): Section => ({ id: `${type}-${Math.random().toString(36).slice(2, 8)}`, type, props })

export function blankLanding(title: string, productId: string): Landing {
  const page = Object.fromEntries(TEXT_KEYS.map((k) => [k, ""])) as unknown as Landing
  return Object.assign(page, {
    title, productId, published: "Draft", lang: "Bangla", menu: "Hide", advance: "None", offers: [], extras: [], variants: [],
    sections: [
      newSection("hero", { headline: title }),
      newSection("benefits", { heading: "কেন নিবেন?", items: [] }),
      newSection("trust", { items: [{ title: "ক্যাশ অন ডেলিভারি", text: "পণ্য হাতে পেয়ে টাকা দিন" }, { title: "৭ দিনে এক্সচেঞ্জ", text: "সাইজ না মিললে বদলে নিন" }] }),
    ],
  })
}

export function parseLanding(raw: unknown): Landing | null {
  let v: any = raw
  if (typeof raw === "string") {
    try { v = JSON.parse(raw) } catch { return null }
  }
  if (!v || typeof v !== "object") return null
  const out: any = {}
  for (const [k, d] of Object.entries(blankLanding("", ""))) out[k] = Array.isArray(d) ? (Array.isArray(v[k]) ? v[k].slice(0, 60) : []) : typeof v[k] === "string" ? v[k].slice(0, 2000) : d
  out.sections = out.sections.filter((s: any) => s && Object.hasOwn(SECTION_KINDS, s.type) && typeof s.id === "string").map((s: any) => ({ id: s.id, type: s.type, props: s.props && typeof s.props === "object" ? s.props : {} }))
  return out
}

/** Usable offers only: a whole number of pieces and a price above zero. */
export function offersOf(page: Landing): Offer[] {
  return page.offers
    .map((o) => ({ qty: Math.floor(Number(o?.qty)), price: Number(o?.price), label: String(o?.label ?? ""), freeDelivery: o?.delivery === "Free", best: o?.best === "Yes" }))
    .filter((o) => o.qty >= 1 && o.qty <= 20 && o.price > 0)
}

export const advanceFor = (mode: string, fixed: string, shipping: number, total: number) =>
  Math.min(total, mode === "Delivery charge" ? shipping : mode === "Fixed amount" ? Math.max(0, Number(fixed) || 0) : 0)

/** An ad's own headline and picture, chosen by its campaign or content tag. */
export function forAd(page: Landing, tags: (string | undefined)[]): Landing {
  const hit = page.variants.find((v) => v?.match && tags.some((tag) => tag?.toLowerCase() === String(v.match).trim().toLowerCase()))
  if (!hit) return page
  return { ...page, sections: page.sections.map((s) => (s.type !== "hero" ? s : { ...s, props: { ...s.props, ...(hit.headline ? { headline: hit.headline } : {}), ...(hit.sub ? { sub: hit.sub } : {}), ...(hit.image ? { images: [{ image: hit.image }], video: "" } : {}) } })) }
}

export const WORDS = {
  Bangla: { order: "অর্ডার করুন", form: "অর্ডার করতে ফর্মটি পূরণ করুন", offer: "অফার বেছে নিন", piece: "টি", choose: "সাইজ / রং", name: "আপনার নাম", phone: "মোবাইল নম্বর (১১ ডিজিট)", district: "জেলা", address: "সম্পূর্ণ ঠিকানা (বাড়ি, রাস্তা, থানা)", price: "পণ্যের দাম", delivery: "ডেলিভারি চার্জ", free: "ফ্রি", total: "সর্বমোট", confirm: "অর্ডার কনফার্ম করুন", cod: "পণ্য হাতে পেয়ে টাকা দিন", advance: "অগ্রিম পাঠান", trx: "ট্রানজেকশন আইডি (TrxID)", thanks: "ধন্যবাদ! আপনার অর্ডার পেয়েছি।", number: "অর্ডার নম্বর", call: "কল করুন", left: "আর মাত্র", stockLeft: "টি বাকি", out: "স্টক শেষ", add: "যোগ করুন", badPhone: "সঠিক ১১ ডিজিটের নম্বর দিন", fill: "নাম, জেলা ও ঠিকানা দিন", failed: "অর্ডার হয়নি, আবার চেষ্টা করুন", more: "আরও পণ্য যোগ করুন", coupon: "কুপন কোড", apply: "দিন", discount: "ছাড়", toFree: "যোগ করলে ডেলিভারি ফ্রি", gotFree: "আপনি ফ্রি ডেলিভারি পাচ্ছেন!", note: "কোনো নির্দেশনা (ঐচ্ছিক)", time: "কখন ডেলিভারি চান", recent: "থেকে একজন অর্ডার করেছেন", hours: "ঘণ্টা আগে", days: "দিন আগে", upsell: "এই পার্সেলেই যোগ করুন", added: "যোগ হয়েছে!", no: "না, থাক", claim: "অফারটি নিন", before: "আগে", after: "পরে" },
  English: { order: "Order now", form: "Fill in the form to order", offer: "Choose your offer", piece: " pcs", choose: "Size / colour", name: "Your name", phone: "Mobile number (11 digits)", district: "District", address: "Full address (house, road, area)", price: "Price", delivery: "Delivery charge", free: "Free", total: "Total", confirm: "Confirm order", cod: "Pay when you receive it", advance: "Send advance", trx: "Transaction ID (TrxID)", thanks: "Thank you! We have your order.", number: "Order number", call: "Call", left: "Only", stockLeft: " left", out: "Out of stock", add: "Add", badPhone: "Enter a valid 11 digit number", fill: "Enter your name, district and address", failed: "The order did not go through. Try again.", more: "Add more products", coupon: "Coupon code", apply: "Apply", discount: "Discount", toFree: "more for free delivery", gotFree: "You get free delivery!", note: "Any instructions (optional)", time: "Preferred delivery time", recent: ": someone ordered", hours: "hours ago", days: "days ago", upsell: "Add to this parcel", added: "Added!", no: "No thanks", claim: "Take the offer", before: "Before", after: "After" },
}
export type Words = (typeof WORDS)["Bangla"]
