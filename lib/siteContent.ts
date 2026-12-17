// Editable storefront content. Each section is stored as JSON in the settings table
// under `content_<key>` and edited in Admin → Site Content. Safe to import on the client.

export type Field =
  | { key: string; label: string; type: "text" | "textarea" | "image" | "product" }
  | { key: string; label: string; type: "select"; options: string[] }
  | { key: string; label: string; type: "list"; item: Field[] }

export type Section = { label: string; help: string; fields: Field[]; defaults: Record<string, any> }

const t = (key: string, label: string): Field => ({ key, label, type: "text" })
const area = (key: string, label: string): Field => ({ key, label, type: "textarea" })
const img = (key: string, label: string): Field => ({ key, label, type: "image" })
const list = (key: string, label: string, item: Field[]): Field => ({ key, label, type: "list", item })

export const HAMPER_STEPS = ["Box", "Outfit", "Extra"]

export const SECTIONS: Record<string, Section> = {
  home: {
    label: "Homepage",
    help: "Empty lists are hidden on the site.",
    fields: [
      img("giftImage", "Gift tile picture"), t("giftTitle", "Gift tile title"), t("giftText", "Gift tile button text"), t("giftLink", "Gift tile link"),
      list("occasions", "Gifts for every occasion (round pictures)", [t("label", "Name"), img("image", "Picture"), t("link", "Link")]),
      list("trust", "Promise cards", [t("title", "Title"), area("text", "Text")]),
      t("reviewsTitle", "Testimonials heading"),
      list("reviews", "Parent testimonials (only add real ones)", [t("name", "Name"), t("location", "Location"), t("detail", "About them"), area("comment", "Comment")]),
      t("galleryTitle", "Community gallery heading"), t("galleryText", "Community gallery text"), t("galleryLink", "Instagram link"),
      list("gallery", "Community photos (with permission)", [img("image", "Photo"), t("handle", "Instagram name"), area("caption", "Caption"), { key: "productId", label: "Product in photo", type: "product" }]),
    ],
    defaults: {
      giftImage: "", giftTitle: "Gift Collections", giftText: "Order now", giftLink: "/gifts",
      occasions: [],
      trust: [
        { title: "Size Exchange", text: "Exchange sizes within 7 days of delivery." },
        { title: "Cash on Delivery", text: "Pay when your parcel arrives, anywhere in Bangladesh." },
      ],
      reviewsTitle: "What parents say", reviews: [],
      galleryTitle: "Join the Mini Bunny family", galleryText: "", galleryLink: "", gallery: [],
    },
  },
  gifts: {
    label: "Gifts & hampers",
    help: "The /gifts page and the build-a-hamper tool.",
    fields: [
      t("heading", "Page heading"), area("subheading", "Text under heading"),
      list("cards", "Gift category cards", [t("emoji", "Emoji"), t("title", "Title"), area("text", "Text"), t("tag", "Tag"), t("link", "Link")]),
      t("bannerTitle", "Banner title (blank hides banner)"), area("bannerText", "Banner text"), t("bannerButton", "Banner button"), t("bannerLink", "Banner link"),
      t("hamperTitle", "Hamper builder title"), t("hamperDiscount", "Hamper discount %"),
      list("hamperItems", "Hamper choices (add products for each step)", [{ key: "step", label: "Step", type: "select", options: HAMPER_STEPS }, { key: "productId", label: "Product", type: "product" }]),
      list("messages", "Suggested gift messages", [t("text", "Message")]),
      t("wrapText", "Gift wrap description (what the customer gets)"),
    ],
    defaults: {
      heading: "Baby Shower & Welcome Gifts", subheading: "Thoughtful gifts for little ones and new parents.",
      cards: [
        { emoji: "🎉", title: "Baby Bundles", text: "Ready-made sets for new arrivals.", tag: "Sets", link: "/bundles" },
        { emoji: "🎁", title: "Digital Gift Cards", text: "Send a gift card with your own message.", tag: "Instant", link: "/gift-cards" },
      ],
      bannerTitle: "", bannerText: "", bannerButton: "", bannerLink: "/bundles",
      hamperTitle: "Build your own hamper", hamperDiscount: "0", hamperItems: [], messages: [], wrapText: "",
    },
  },
  lookbook: {
    label: "Lookbook",
    help: "The /lookbook page.",
    fields: [
      img("heroImage", "Top picture"), t("eyebrow", "Small line above title"), t("title", "Title"), area("subtitle", "Text"),
      list("looks", "Looks", [t("title", "Title"), t("subtitle", "Small line"), img("image", "Picture"), t("link", "Shop link")]),
    ],
    defaults: { heroImage: "", eyebrow: "", title: "Lookbook", subtitle: "", looks: [] },
  },
  store: {
    label: "Contact, delivery & sign-in",
    help: "WhatsApp button, delivery wording, age groups and the sign-in pages. Support email, phone and social links are in Store Settings.",
    fields: [
      t("whatsapp", "WhatsApp number (blank hides the button)"),
      t("deliveryDhaka", "Delivery time inside Dhaka"), t("deliveryOutside", "Delivery time outside Dhaka"),
      t("giftCardAmounts", "Gift card amounts, comma separated"),
      list("ages", "Age groups (code must match product sizes)", [t("code", "Size code"), t("label", "Name"), t("note", "Short note")]),
      img("loginImage", "Sign-in page picture"), t("loginTitle", "Sign-in picture title"), area("loginText", "Sign-in picture text"),
      img("registerImage", "Sign-up page picture"), t("registerTitle", "Sign-up picture title"), area("registerText", "Sign-up picture text"),
    ],
    defaults: {
      whatsapp: "", deliveryDhaka: "1–2 business days", deliveryOutside: "3–5 business days",
      giftCardAmounts: "500, 1000, 2000, 3000, 5000, 10000",
      ages: [
        { code: "0-3M", label: "0–3 Months", note: "Newborn" }, { code: "3-6M", label: "3–6 Months", note: "Infant" },
        { code: "6-12M", label: "6–12 Months", note: "Crawler" }, { code: "12-18M", label: "12–18 Months", note: "First steps" },
        { code: "18-24M", label: "18–24 Months", note: "Toddler" }, { code: "2-4Y", label: "2–4 Years", note: "Play & explore" },
      ],
      loginImage: "", loginTitle: "Made with Love.", loginText: "Track your orders and save your favourites.",
      registerImage: "", registerTitle: "Welcome to Mini Bunny", registerText: "Create an account for faster checkout.",
    },
  },
}

export function withDefaults(key: string, raw?: string | null): any {
  const section = SECTIONS[key]
  let saved: Record<string, any> = {}
  try { saved = JSON.parse(raw || "{}") || {} } catch {}
  return Object.fromEntries(Object.entries(section.defaults).map(([k, d]) => [k, typeof saved[k] === typeof d && Array.isArray(saved[k]) === Array.isArray(d) ? saved[k] : d]))
}

/** Keeps only known fields, so the settings table never holds stray data. */
export function clean(fields: Field[], value: any): any {
  return Object.fromEntries(
    fields.map((f) => {
      const v = value?.[f.key]
      if (f.type === "list") return [f.key, (Array.isArray(v) ? v : []).slice(0, 40).map((row) => clean(f.item, row))]
      let s = String(v ?? "").slice(0, 2000)
      // links and pictures: same-site paths or http(s) only
      if ((f.type === "image" || /link/i.test(f.key)) && s && !/^(\/(?!\/)|https?:\/\/)/.test(s)) s = ""
      return [f.key, s]
    })
  )
}
