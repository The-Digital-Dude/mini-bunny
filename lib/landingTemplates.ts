import { blankLanding, newSection as s, type Landing } from "@/lib/landing"

const trust = () => s("trust", { items: [{ title: "ক্যাশ অন ডেলিভারি", text: "পণ্য হাতে পেয়ে টাকা দিন" }, { title: "৭ দিনে এক্সচেঞ্জ", text: "সমস্যা হলে বদলে নিন" }] })
const steps = () => s("steps", { heading: "অর্ডার করবেন যেভাবে", items: [{ title: "ফর্ম পূরণ করুন", text: "নাম, নম্বর ও ঠিকানা" }, { title: "আমরা কল করব", text: "অর্ডার নিশ্চিত করতে" }, { title: "পার্সেল হাতে নিন", text: "তারপর টাকা দিন" }] })
const faq = () => s("faq", { heading: "সাধারণ প্রশ্ন", items: [{ q: "কতদিনে পাবো?", a: "ঢাকায় ১-২ দিন, ঢাকার বাইরে ২-৪ দিন।" }] })

export const TEMPLATES: Record<string, { sections: (title: string) => Landing["sections"]; style?: Partial<Landing> }> = {
  Simple: { sections: (title) => blankLanding(title, "").sections },
  "Baby product": { style: { font: "Baloo", corners: "Round" }, sections: (title) => [s("hero", { headline: title }), trust(), s("features", { heading: "বাবুর জন্য কেন ভালো", items: [{ icon: "Shield", title: "নিরাপদ উপাদান" }, { icon: "Baby", title: "নরম ও আরামদায়ক" }, { icon: "Refresh", title: "সহজে পরিষ্কার" }] }), s("benefits", { heading: "কেন নিবেন?", items: [] }), steps(), faq()] },
  Clothing: { sections: (title) => [s("hero", { headline: title }), s("slider", { heading: "সব রং দেখুন", images: [] }), s("specs", { heading: "সাইজ চার্ট", table: "সাইজ | বয়স | লম্বা (ইঞ্চি)\nS | ০-৬ মাস | ১৬\nM | ৬-১২ মাস | ১৮" }), trust(), faq()] },
  Gadget: { style: { font: "Hind", corners: "Soft" }, sections: (title) => [s("hero", { headline: title }), s("reels", { heading: "ব্যবহার দেখুন", items: [] }), s("compare", { heading: "কেন আমাদেরটা", ours: "আমাদের", theirs: "সাধারণ", rows: [{ point: "মান", ours: "yes", theirs: "no" }] }), s("box", { heading: "বক্সে যা থাকছে", items: [] }), trust(), faq()] },
  "Combo offer": { sections: (title) => [s("hero", { headline: title }), s("urgency", { text: "অফার চলছে", stockBelow: "20" }), s("columns", { count: "3", items: [] }), s("button", { text: "অফারটি নিন" }), trust(), steps()] },
  "Gift set": { style: { accent: "#8b2f6b", corners: "Round" }, sections: (title) => [s("hero", { headline: title }), s("imageText", { heading: "উপহার হিসেবে দারুণ", side: "Left" }), s("box", { heading: "সেটে যা আছে", items: [] }), s("reviews", { heading: "ক্রেতাদের মতামত", items: [] }), trust()] },
}

export const fromTemplate = (name: string, title: string, productId: string): Landing => {
  const t = TEMPLATES[name] ?? TEMPLATES.Simple
  return { ...blankLanding(title, productId), ...t.style, sections: t.sections(title) }
}
