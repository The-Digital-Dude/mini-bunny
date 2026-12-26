// Single product landing pages, built in Admin → Website → Landing pages. Each page is JSON in
// the settings table under `landing:<slug>`. Safe to import on the client.

import type { Field } from "@/lib/siteContent"

const t = (key: string, label: string): Field => ({ key, label, type: "text" })
const area = (key: string, label: string): Field => ({ key, label, type: "textarea" })
const img = (key: string, label: string): Field => ({ key, label, type: "image" })
const pick = (key: string, label: string, options: string[]): Field => ({ key, label, type: "select", options })
const list = (key: string, label: string, item: Field[]): Field => ({ key, label, type: "list", item })

export const SECTION_KINDS: Record<string, { label: string; fields: Field[] }> = {
  hero: { label: "Hero (headline, video, pictures)", fields: [t("headline", "Headline"), area("sub", "Text under it"), t("video", "Video link (YouTube, Facebook or .mp4)"), list("images", "Pictures (empty shows the product's pictures)", [img("image", "Picture")])] },
  benefits: { label: "Benefits", fields: [t("heading", "Heading"), list("items", "Benefits", [t("title", "Benefit"), area("text", "Short explanation")])] },
  details: { label: "Details, size chart, how to use", fields: [t("heading", "Heading"), area("text", "Text (one point per line)"), img("image", "Picture or size chart")] },
  reviews: { label: "Customer reviews", fields: [t("heading", "Heading"), list("items", "Reviews (only real ones)", [img("image", "Screenshot or photo"), t("name", "Name"), area("text", "What they said")])] },
  faq: { label: "Questions and answers", fields: [t("heading", "Heading"), list("items", "Questions", [t("q", "Question"), area("a", "Answer")])] },
  trust: { label: "Promises", fields: [list("items", "Promises", [t("title", "Title"), t("text", "Small text")])] },
  urgency: { label: "Offer countdown and low stock", fields: [t("text", "Line above the countdown"), { key: "ends", label: "Offer really ends at (Bangladesh time)", type: "datetime" }, t("stockBelow", "Show 'only N left' when stock is this or lower")] },
}

export const SETTING_FIELDS: Field[] = [
  t("title", "Page name"),
  { key: "productId", label: "Product being sold", type: "product" },
  pick("published", "Status", ["Draft", "Live"]),
  pick("lang", "Language of buttons and form", ["Bangla", "English"]),
  pick("menu", "Shop menu and footer", ["Hide", "Show"]),
  t("button", "Order button text (empty uses the standard)"),
  list("offers", "Quantity offers (empty sells one at the product price)", [t("qty", "How many pieces"), t("price", "Total price ৳"), t("label", "Name, such as Buy 2 and save"), pick("delivery", "Delivery", ["Charged", "Free"]), pick("best", "Highlight as best", ["No", "Yes"])]),
  { key: "bumpId", label: "Order bump: extra item to tick (optional)", type: "product" },
  t("bumpPrice", "Order bump price ৳"),
  t("bumpText", "Order bump line"),
  pick("advance", "Advance payment before delivery", ["None", "Delivery charge", "Fixed amount"]),
  t("advanceAmount", "Fixed advance ৳"),
  t("phone", "Call button number (empty hides it)"),
  t("whatsapp", "WhatsApp number (empty hides it)"),
]

export type Offer = { qty: number; price: number; label: string; freeDelivery: boolean; best: boolean }
export type Section = { id: string; type: string; props: any }
export type Landing = Record<"title" | "productId" | "published" | "lang" | "menu" | "button" | "bumpId" | "bumpPrice" | "bumpText" | "advance" | "advanceAmount" | "phone" | "whatsapp" | "testWith", string> & { offers: any[]; sections: Section[] }

export const LANDING_PREFIX = "landing:"
export const validSlug = (s: string) => /^[a-z0-9][a-z0-9-]{1,60}$/.test(s)
export const refFor = (slug: string) => `lp:${slug}`

export const newSection = (type: string, props: any = {}): Section => ({ id: `${type}-${Math.random().toString(36).slice(2, 8)}`, type, props })

export function blankLanding(title: string, productId: string): Landing {
  return {
    title, productId, published: "Draft", lang: "Bangla", menu: "Hide", button: "", bumpId: "", bumpPrice: "", bumpText: "", advance: "None", advanceAmount: "", phone: "", whatsapp: "", testWith: "", offers: [],
    sections: [
      newSection("hero", { headline: title }),
      newSection("benefits", { heading: "কেন নিবেন?", items: [] }),
      newSection("trust", { items: [{ title: "ক্যাশ অন ডেলিভারি", text: "পণ্য হাতে পেয়ে টাকা দিন" }, { title: "৭ দিনে এক্সচেঞ্জ", text: "সাইজ না মিললে বদলে নিন" }] }),
    ],
  }
}

export function parseLanding(raw: unknown): Landing | null {
  let v: any = raw
  if (typeof raw === "string") {
    try { v = JSON.parse(raw) } catch { return null }
  }
  if (!v || typeof v !== "object") return null
  const base = blankLanding("", "")
  const out: any = {}
  for (const [k, d] of Object.entries(base)) out[k] = Array.isArray(d) ? (Array.isArray(v[k]) ? v[k].slice(0, 30) : []) : typeof v[k] === "string" ? v[k].slice(0, 2000) : d
  out.sections = out.sections.filter((s: any) => s && Object.hasOwn(SECTION_KINDS, s.type) && typeof s.id === "string").map((s: any) => ({ id: s.id, type: s.type, props: s.props && typeof s.props === "object" ? s.props : {} }))
  return out
}

/** Usable offers only: a whole number of pieces and a price above zero. */
export function offersOf(page: Landing): Offer[] {
  return page.offers
    .map((o) => ({ qty: Math.floor(Number(o?.qty)), price: Number(o?.price), label: String(o?.label ?? ""), freeDelivery: o?.delivery === "Free", best: o?.best === "Yes" }))
    .filter((o) => o.qty >= 1 && o.qty <= 20 && o.price > 0)
}

export const advanceFor = (page: Landing, shipping: number, total: number) =>
  Math.min(total, page.advance === "Delivery charge" ? shipping : page.advance === "Fixed amount" ? Math.max(0, Number(page.advanceAmount) || 0) : 0)

export const WORDS = {
  Bangla: { order: "অর্ডার করুন", form: "অর্ডার করতে ফর্মটি পূরণ করুন", offer: "অফার বেছে নিন", piece: "টি", choose: "সাইজ / রং", name: "আপনার নাম", phone: "মোবাইল নম্বর (১১ ডিজিট)", district: "জেলা", address: "সম্পূর্ণ ঠিকানা (বাড়ি, রাস্তা, থানা)", price: "পণ্যের দাম", delivery: "ডেলিভারি চার্জ", free: "ফ্রি", total: "সর্বমোট", confirm: "অর্ডার কনফার্ম করুন", cod: "পণ্য হাতে পেয়ে টাকা দিন", advance: "অগ্রিম পাঠান", trx: "ট্রানজেকশন আইডি (TrxID)", thanks: "ধন্যবাদ! আপনার অর্ডার পেয়েছি।", number: "অর্ডার নম্বর", call: "কল করুন", left: "আর মাত্র", stockLeft: "টি বাকি", out: "স্টক শেষ", add: "যোগ করুন", badPhone: "সঠিক ১১ ডিজিটের নম্বর দিন", fill: "নাম, জেলা ও ঠিকানা দিন", failed: "অর্ডার হয়নি, আবার চেষ্টা করুন" },
  English: { order: "Order now", form: "Fill in the form to order", offer: "Choose your offer", piece: " pcs", choose: "Size / colour", name: "Your name", phone: "Mobile number (11 digits)", district: "District", address: "Full address (house, road, area)", price: "Price", delivery: "Delivery charge", free: "Free", total: "Total", confirm: "Confirm order", cod: "Pay when you receive it", advance: "Send advance", trx: "Transaction ID (TrxID)", thanks: "Thank you! We have your order.", number: "Order number", call: "Call", left: "Only", stockLeft: " left", out: "Out of stock", add: "Add", badPhone: "Enter a valid 11 digit number", fill: "Enter your name, district and address", failed: "The order did not go through. Try again." },
}
