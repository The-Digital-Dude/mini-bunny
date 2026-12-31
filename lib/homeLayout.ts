// The homepage as a list of sections. Safe to import on the client.
import type { Field } from "@/lib/siteContent"

export const LAYOUT_KEYS = { draft: "home_layout_draft", live: "home_layout", previous: "home_layout_previous" } as const

export type HomeSection = {
  id: string
  type: string
  hidden?: boolean
  from?: string // YYYY-MM-DD, Bangladesh time
  to?: string
  bg?: "" | "white" | "blue" | "pink"
  space?: "" | "none" | "large"
  device?: "" | "phone" | "desktop"
  props: Record<string, any>
}

const t = (key: string, label: string): Field => ({ key, label, type: "text" })
const area = (key: string, label: string): Field => ({ key, label, type: "textarea" })
const img = (key: string, label: string): Field => ({ key, label, type: "image" })
const list = (key: string, label: string, item: Field[]): Field => ({ key, label, type: "list", item })
const pick = (key: string, label: string, options: string[]): Field => ({ key, label, type: "select", options })
const heading = t("heading", "Heading")
const count = pick("count", "How many products", ["4", "5", "8", "10", "12"])
const category: Field = { key: "slug", label: "Category", type: "category" }
const products = list("items", "Chosen products", [{ key: "productId", label: "Product", type: "product" }])

const pinned = list("pinned", "Show these first", [{ key: "productId", label: "Product", type: "product" }])

export const SOURCES = ["Newest", "On sale", "Featured", "One category", "Hand-picked"]

const slides = list("slides", "Banner slides", [
  img("image", "Picture (wide)"), img("mobileImage", "Phone picture (optional)"), t("link", "Opens this page"),
  t("title", "Headline on phones"), t("buttonText", "Button text on phones"),
  pick("focus", "Side to keep on phones", ["center", "left", "right"]), pick("show", "On site", ["Show", "Hide"]),
])

export const SECTION_TYPES: Record<string, { label: string; help: string; fields: Field[]; defaults: Record<string, any> }> = {
  banners: {
    label: "Banner slider", help: "Your banner slides, with the gift tile beside them.",
    fields: [slides, pick("tile", "Gift tile beside the slider", ["Show", "Hide"]), img("giftImage", "Tile picture"), t("giftTitle", "Tile title"), t("giftText", "Tile button text"), t("giftLink", "Tile link")],
    defaults: { slides: [],  tile: "Show", giftImage: "", giftTitle: "Gift Collections", giftText: "Order now", giftLink: "/gifts" },
  },
  categories: {
    label: "Categories", help: "Picture tiles. With none chosen, the first five categories show.",
    fields: [heading, list("items", "Categories", [category])],
    defaults: { heading: "Most popular categories", items: [] },
  },
  categoryRow: {
    label: "Category row", help: "One category's picture with its newest products beside it.",
    fields: [category, pick("count", "How many products", ["4", "8"]), pinned],
    defaults: { slug: "", count: "4" },
  },
  products: {
    label: "Product grid", help: "Choose where the products come from. Category and hand-picked need the boxes below.",
    fields: [heading, pick("source", "Products", SOURCES), category, products, pinned, count, t("link", "“See all” link (blank hides it)")],
    defaults: { heading: "New arrivals", source: "Newest", slug: "", items: [], count: "8", link: "/shop" },
  },
  deals: {
    label: "Deals", help: "Discounted products first, then the newest.",
    fields: [heading, count, pinned], defaults: { heading: "Today's big deals", count: "10" },
  },
  picks: {
    label: "Editors' picks", help: "With no products chosen, featured ones show.",
    fields: [t("eyebrow", "Small line"), heading, area("text", "Text"), t("button", "Button text"), t("link", "Button link"), products],
    defaults: { eyebrow: "Editors' picks", heading: "Parent favorites", text: "Hand-picked essentials our community reaches for again and again.", button: "Shop these finds", link: "/shop", items: [] },
  },
  pictureBanner: {
    label: "Picture banner", help: "A wide picture that links somewhere.",
    fields: [img("image", "Picture (wide)"), img("mobileImage", "Phone picture (optional)"), t("link", "Link"), heading, t("button", "Button text (optional)")],
    defaults: { image: "", mobileImage: "", link: "/shop", heading: "", button: "" },
  },
  textImage: {
    label: "Text with picture", help: "A short message beside a picture.",
    fields: [heading, area("text", "Text"), img("image", "Picture"), pick("side", "Picture side", ["Right", "Left"]), t("button", "Button text"), t("link", "Button link")],
    defaults: { heading: "Made with love", text: "", image: "", side: "Right", button: "Shop now", link: "/shop" },
  },
  occasions: {
    label: "Gift occasions", help: "Round pictures. With none added, your gift subcategories show.",
    fields: [heading, list("items", "Circles", [t("label", "Name"), img("image", "Picture"), t("link", "Link")])],
    defaults: { heading: "Gifts for every occasion", items: [] },
  },
  age: {
    label: "Shop by age", help: "Products are matched by the age written in their name, tags or description.",
    fields: [t("eyebrow", "Small line"), heading, area("text", "Text")],
    defaults: { eyebrow: "Fit For Every Growth Stage", heading: "Find Products For Your Baby", text: "Pick your baby's age stage for instant size recommendations and curated babywear." },
  },
  bundles: {
    label: "Bundles", help: "Your newest active bundles.",
    fields: [t("eyebrow", "Small line"), heading, pick("count", "How many", ["3", "6"])],
    defaults: { eyebrow: "Baby Shower & Milestones", heading: "Bundles & Starter Kits", count: "3" },
  },
  promises: {
    label: "Promise cards", help: "Delivery, exchange and payment promises.",
    fields: [list("items", "Cards", [t("title", "Title"), area("text", "Text")])], defaults: { items: [] },
  },
  reviews: {
    label: "Reviews", help: "Only add real reviews. Hidden while empty.",
    fields: [heading, list("items", "Reviews", [t("name", "Name"), t("location", "Location"), t("detail", "About them"), area("comment", "Comment")])],
    defaults: { heading: "What parents say", items: [] },
  },
  gallery: {
    label: "Photo gallery", help: "Customer photos, with permission. Hidden while empty.",
    fields: [heading, area("text", "Text"), t("link", "Instagram link"), list("items", "Photos", [img("image", "Photo"), t("handle", "Instagram name"), area("caption", "Caption")])],
    defaults: { heading: "Join the Mini Bunny family", text: "", link: "", items: [] },
  },
  countdown: {
    label: "Offer countdown", help: "Disappears by itself when the time runs out.",
    fields: [heading, t("text", "Text"), { key: "ends", label: "Ends (Bangladesh time)", type: "datetime" }, t("button", "Button text"), t("link", "Button link")],
    defaults: { heading: "Eid offer ends in", text: "", ends: "", button: "Shop the offer", link: "/shop?sale=true" },
  },
  video: {
    label: "Video", help: "Paste a YouTube or Facebook video address.",
    fields: [heading, t("url", "Video address")], defaults: { heading: "", url: "" },
  },
  notice: {
    label: "Scrolling notice", help: "A thin moving strip.",
    fields: [list("items", "Messages", [t("text", "Message")])], defaults: { items: [{ text: "Cash on delivery all over Bangladesh" }] },
  },
  faq: {
    label: "FAQ", help: "Questions that fold open.",
    fields: [heading, list("items", "Questions", [t("q", "Question"), area("a", "Answer")])], defaults: { heading: "Common questions", items: [] },
  },
  recent: { label: "Recently viewed", help: "Shows each shopper what they looked at.", fields: [], defaults: {} },
}

export const newSection = (type: string, props: Record<string, any> = {}): HomeSection => ({
  id: `${type}-${Math.random().toString(36).slice(2, 8)}`,
  type,
  props: { ...structuredClone(SECTION_TYPES[type].defaults), ...props },
})

/** Saved text → sections, dropping anything unknown. Null when there is nothing usable. */
export function parseLayout(raw: string | null | undefined): HomeSection[] | null {
  try {
    const list = JSON.parse(raw || "null")
    if (!Array.isArray(list)) return null
    const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "")
    const one = <T extends string>(v: unknown, allowed: T[]) => (allowed.includes(v as T) ? (v as T) : "")
    const seen = new Set<string>()
    return list
      .filter((s) => s && Object.hasOwn(SECTION_TYPES, s.type) && typeof s.id === "string" && !seen.has(s.id) && seen.add(s.id))
      .slice(0, 40)
      .map((s): HomeSection => ({
        id: s.id.slice(0, 40),
        type: s.type,
        hidden: s.hidden === true,
        from: date(s.from),
        to: date(s.to),
        bg: one(s.bg, ["white", "blue", "pink"]) as HomeSection["bg"],
        space: one(s.space, ["none", "large"]) as HomeSection["space"],
        device: one(s.device, ["phone", "desktop"]) as HomeSection["device"],
        // missing or wrongly shaped values fall back to the section's default
        props: Object.fromEntries(Object.entries(SECTION_TYPES[s.type].defaults).map(([k, d]) => {
          const v = s.props?.[k]
          return [k, Array.isArray(d) ? (Array.isArray(v) ? v.filter((x) => x && typeof x === "object").slice(0, 60) : d) : typeof v === "string" ? v : d]
        })),
      }))
  } catch {
    return null
  }
}

export const dhakaToday = (now = new Date()) => new Date(now.getTime() + 6 * 3600_000).toISOString().slice(0, 10)

export function isShowing(s: HomeSection, today = dhakaToday()) {
  return !s.hidden && (!s.from || today >= s.from) && (!s.to || today <= s.to)
}

export const safeLink = (v: unknown, fallback = "/shop") => (typeof v === "string" && /^(\/(?!\/)|https?:\/\/)/.test(v) ? v : fallback)

/** Today's homepage, built from the settings it used before the builder. */
export function defaultLayout(content: any, rowSlugs: string[], giftHasChildren: boolean): HomeSection[] {
  const fixed = (type: string, props: Record<string, any> = {}, extra: Partial<HomeSection> = {}): HomeSection => ({
    id: type, type, props: { ...structuredClone(SECTION_TYPES[type].defaults), ...props }, ...extra,
  })
  return [
    fixed("banners", { giftImage: content.giftImage, giftTitle: content.giftTitle, giftText: content.giftText, giftLink: content.giftLink }),
    fixed("categories"),
    ...rowSlugs.map((slug) => fixed("categoryRow", { slug }, { id: `row-${slug}` })),
    fixed("recent"),
    fixed("deals"),
    fixed("occasions", { items: giftHasChildren ? [] : content.occasions }),
    fixed("picks"),
    fixed("age"),
    fixed("products", { heading: "Mini Bunny Bestsellers", source: "Featured", count: "8" }, { id: "bestsellers", bg: "white" }),
    fixed("bundles"),
    fixed("promises", { items: content.trust }, { bg: "white" }),
    fixed("reviews", { heading: content.reviewsTitle, items: content.reviews }),
    fixed("gallery", { heading: content.galleryTitle, text: content.galleryText, link: content.galleryLink, items: content.gallery }),
  ]
}
