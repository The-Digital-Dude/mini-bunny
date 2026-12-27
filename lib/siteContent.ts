// Editable storefront content. Each section is stored as JSON in the settings table
// under `content_<key>` and edited in Admin → Site Content. Safe to import on the client.

export type Field =
  | { key: string; label: string; type: "text" | "textarea" | "image" | "product" | "category" | "datetime" | "color" }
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
    help: "Empty lists are hidden on the site. With no category rows chosen, the first 5 categories that have products are shown. A category with no active products is not shown.",
    fields: [
      list("categories", "Category rows (first 5 are shown, in this order)", [{ key: "slug", label: "Category", type: "category" }]),
      img("giftImage", "Gift tile picture"), t("giftTitle", "Gift tile title"), t("giftText", "Gift tile button text"), t("giftLink", "Gift tile link"),
      list("occasions", "Gifts for every occasion (round pictures)", [t("label", "Name"), img("image", "Picture"), t("link", "Link")]),
      list("trust", "Promise cards", [t("title", "Title"), area("text", "Text")]),
      t("reviewsTitle", "Testimonials heading"),
      list("reviews", "Parent testimonials (only add real ones)", [t("name", "Name"), t("location", "Location"), t("detail", "About them"), area("comment", "Comment")]),
      t("galleryTitle", "Community gallery heading"), t("galleryText", "Community gallery text"), t("galleryLink", "Instagram link"),
      list("gallery", "Community photos (with permission)", [img("image", "Photo"), t("handle", "Instagram name"), area("caption", "Caption"), { key: "productId", label: "Product in photo", type: "product" }]),
    ],
    defaults: {
      categories: [],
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
  topbar: {
    label: "Top bar",
    help: "The thin strip above the menu on every shop page. Type your own message, or leave it empty to show the free delivery limit (or the standard line). A running flash sale always shows instead.",
    fields: [
      t("text", "Your message (leave empty for automatic)"),
      { key: "show", label: "Top bar", type: "select", options: ["Show", "Hide"] },
    ],
    defaults: { text: "", show: "Show" },
  },
  gifts: {
    label: "Gifts & hampers",
    help: "The /gifts page and the build-a-hamper tool.",
    fields: [
      t("heading", "Page heading"), area("subheading", "Text under heading"),
      list("cards", "Gift category cards", [img("image", "Picture"), t("emoji", "Emoji"), t("title", "Title"), area("text", "Text"), t("tag", "Tag"), t("link", "Link")]),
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
  sizes: {
    label: "Size charts",
    help: "The size guide page, the size assistant and the product size popup. Clear a list to hide that tab.",
    fields: [
      t("clothingTitle", "Clothing chart title"), area("clothingText", "Clothing chart text"),
      list("clothing", "Clothing sizes (smallest first)", [t("size", "Size code (as on products)"), t("age", "Age"), t("weight", "Weight"), t("height", "Height"), t("chest", "Chest"), t("tip", "Fit tip"), t("fitNote", "Assistant advice"), t("minKg", "Assistant picks this from weight (kg)"), t("minCm", "or from height (cm)"), t("minMonths", "or from age (months)")]),
      t("sleepTitle", "Sleep guide title"), area("sleepText", "Sleep guide text"), list("sleep", "Sleep cards", [t("tag", "Small label"), t("title", "Title"), area("text", "Text")]),
      t("feedingTitle", "Feeding guide title"), area("feedingText", "Feeding guide text"), list("feeding", "Feeding cards", [t("tag", "Small label"), t("title", "Title"), area("text", "Text")]),
      t("travelTitle", "Carrier guide title"), area("travelText", "Carrier guide text"), list("travel", "Carrier cards", [t("tag", "Small label"), t("title", "Title"), area("text", "Text")]),
      list("measure", "How to measure", [t("title", "Title"), area("text", "Text")]),
      area("sizingTip", "Sizing tip at the bottom"),
    ],
    defaults: {
      clothingTitle: "Baby & Toddler Clothing Size Chart", clothingText: "Use weight and height first; age is only a guide.",
      clothing: [
        {"size": "0-3M", "age": "0–3 Months", "weight": "3.0 – 5.5 kg", "height": "50 – 61 cm", "chest": "40 cm", "tip": "Fold-over scratch mittens", "fitNote": "Gentle easy-snap access for newborns.", "minKg": "", "minCm": "", "minMonths": ""},
        {"size": "3-6M", "age": "3–6 Months", "weight": "5.5 – 7.5 kg", "height": "61 – 67 cm", "chest": "43 cm", "tip": "2-way diaper zip", "fitNote": "Snug, soft fit with a gentle neckline.", "minKg": "5", "minCm": "60", "minMonths": "2.5"},
        {"size": "6-12M", "age": "6–12 Months", "weight": "7.5 – 9.5 kg", "height": "67 – 76 cm", "chest": "46 cm", "tip": "Non-slip crawler knees", "fitNote": "A cosy fit with room for growth and diapers.", "minKg": "6.8", "minCm": "66", "minMonths": "5"},
        {"size": "12-18M", "age": "12–18 Months", "weight": "9.5 – 11.5 kg", "height": "76 – 83 cm", "chest": "49 cm", "tip": "Roomy diaper bottom", "fitNote": "Comfortable length for active exploring.", "minKg": "9", "minCm": "74", "minMonths": "10"},
        {"size": "18-24M", "age": "18–24 Months", "weight": "11.5 – 13.5 kg", "height": "83 – 90 cm", "chest": "52 cm", "tip": "Active stretch waist", "fitNote": "Diaper room and extra leg length for early walking.", "minKg": "10.5", "minCm": "80", "minMonths": "15"},
        {"size": "2-3Y", "age": "2–3 Years", "weight": "13.5 – 15.5 kg", "height": "90 – 98 cm", "chest": "54 cm", "tip": "Easy pull-on design", "fitNote": "Plenty of comfort and stretch for toddlers.", "minKg": "12.5", "minCm": "88", "minMonths": "20"},
        {"size": "3-4Y", "age": "3–4 Years", "weight": "15.5 – 18.0 kg", "height": "98 – 105 cm", "chest": "56 cm", "tip": "Pre-shrunk cotton", "fitNote": "Relaxed chest room for active toddlers.", "minKg": "14.5", "minCm": "98", "minMonths": "30"},
        {"size": "4-5Y", "age": "4–5 Years", "weight": "18.0 – 21.0 kg", "height": "105 – 112 cm", "chest": "58 cm", "tip": "Reinforced seams", "fitNote": "Room to move for bigger kids.", "minKg": "18", "minCm": "105", "minMonths": "48"},
      ],
      sleepTitle: "Sleepwear & TOG ratings", sleepText: "TOG measures how warm a sleeping bag or swaddle is.",
      sleep: [
        {"tag": "0.5 TOG · Summer", "title": "Warm / AC rooms (24°C – 27°C)", "text": "Single layer bamboo or muslin. A short-sleeve bodysuit or just a diaper underneath."},
        {"tag": "1.0 TOG · All season", "title": "Standard comfort (20°C – 23°C)", "text": "Double layer cotton with a long-sleeve sleepsuit or bodysuit."},
        {"tag": "2.5 TOG · Winter", "title": "Cooler weather (16°C – 19°C)", "text": "Padded sleep bag. Avoid loose blankets in the crib."},
      ],
      feedingTitle: "Bottle nipple flow stages", feedingText: "Pick the flow to suit your baby's age and feeding.",
      feeding: [
        {"tag": "0–3 Months", "title": "Stage 1: Slow flow", "text": "Slow flow helps prevent gulping and gas in newborns."},
        {"tag": "3–6 Months", "title": "Stage 2: Medium flow", "text": "Slightly faster as sucking gets stronger."},
        {"tag": "6–12+ Months", "title": "Stage 3: Fast flow", "text": "Steady faster flow for bigger feeds."},
        {"tag": "6M+ thick liquids", "title": "Y-cut: Variable flow", "text": "For thickened formula or cereal feeds."},
      ],
      travelTitle: "Baby carrier guide", travelText: "Keep hips in the natural M position.",
      travel: [
        {"tag": "Inward front carry", "title": "0–6 Months (3.5 – 7.5 kg)", "text": "Supports head and neck, knees higher than bottom."},
        {"tag": "Outward front carry", "title": "6–12 Months (7.5 – 11.5 kg)", "text": "For babies with steady head control."},
        {"tag": "Back carry", "title": "12–36 Months (10 – 20 kg)", "text": "A padded waist belt moves the weight to your hips."},
      ],
      measure: [
        {"title": "Length / Height", "text": "Lay baby flat and measure from the top of the head to the heel."},
        {"title": "Weight", "text": "Use a recent weight. It is often the most reliable sizing guide."},
        {"title": "Chest", "text": "Measure around the fullest part of the chest, under the arms."},
        {"title": "Waist", "text": "Measure gently around the tummy, just above the diaper."},
      ],
      sizingTip: "Every baby grows at their own pace. If yours is at the top of a size, choose one size up.",
    },
  },
  chat: {
    label: "WhatsApp popup",
    help: "The floating WhatsApp button. It appears once a number is set under Contact, delivery & sign-in. Write {baby} in a message to include the saved baby's name.",
    fields: [
      t("name", "Popup name"), t("tagline", "Line under the name"), t("button", "Floating button label"),
      t("greetingTitle", "Greeting"), area("greeting", "Greeting text"),
      list("actions", "Quick buttons", [t("title", "Button title"), t("note", "Small text"), area("message", "Message sent on WhatsApp")]),
    ],
    defaults: {
      name: "Mini Bunny", tagline: "Chat with us on WhatsApp", button: "WhatsApp",
      greetingTitle: "Assalamu Alaikum! 🐰", greeting: "Welcome to Mini Bunny. How can we help you today?",
      actions: [
        { title: "Size & fabric advice", note: "Sizes and fabric questions", message: "Hi Mini Bunny! I need size and fabric advice for {baby}." },
        { title: "Gift ideas", note: "Ideas for gifting", message: "Hi Mini Bunny! Can you help me choose a gift for a baby?" },
        { title: "Cash on Delivery order", note: "Order by chat", message: "Hi Mini Bunny! I would like to place a Cash on Delivery order." },
        { title: "Track my delivery", note: "Ask about your parcel", message: "Hi Mini Bunny! Could you help me track my order?" },
      ],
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
