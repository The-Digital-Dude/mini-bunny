// Homepage slider content, stored as JSON in the settings table under `hero_slides`.
export const HERO_SLIDES_KEY = "hero_slides"

export type HeroSlide = {
  image: string
  mobileImage?: string
  focus: "left" | "center" | "right" // which side of the wide banner to keep when cropping on phones
  link: string
  title: string
  buttonText: string
  active: boolean
}

export function parseHeroSlides(raw: string | null | undefined): HeroSlide[] {
  try {
    const list = JSON.parse(raw || "[]")
    if (!Array.isArray(list)) return []
    return list
      .filter((s) => s && typeof s.image === "string" && s.image)
      .map((s) => ({
        image: s.image,
        mobileImage: typeof s.mobileImage === "string" && s.mobileImage ? s.mobileImage : undefined,
        focus: ["left", "center", "right"].includes(s.focus) ? s.focus : "center",
        // only same-site paths or http(s) links
        link: typeof s.link === "string" && /^(\/(?!\/)|https?:\/\/)/.test(s.link) ? s.link : "/shop",
        title: String(s.title || "").slice(0, 120),
        buttonText: String(s.buttonText || "Shop Now").slice(0, 30),
        active: s.active !== false,
      }))
  } catch {
    return []
  }
}

const slide = (k: string, link: string, title: string, focus: HeroSlide["focus"]): HeroSlide => ({
  image: `/banners/${k}.webp`, mobileImage: `/banners/${k}-phone.webp`, focus, link, title, buttonText: "Shop Now", active: true,
})

// Used until banners are saved from Admin → Homepage banners.
export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  slide("a", "/shop", "Premium baby products for a happier childhood", "left"),
  slide("b", "/shop", "Little happiness for your little one", "right"),
  slide("c", "/gifts", "Gifts they will love to grow with", "right"),
  slide("d", "/bundles", "Grow, play and dream together", "right"),
]
