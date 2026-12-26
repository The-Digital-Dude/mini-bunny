// Fonts offered in Design. Not preloaded, so a browser downloads only the one in use.
import { Baloo_Da_2, Hind_Siliguri, Nunito, Playfair_Display, Poppins } from "next/font/google"

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], preload: false })
const nunito = Nunito({ subsets: ["latin"], preload: false })
const playfair = Playfair_Display({ subsets: ["latin"], preload: false })
const hind = Hind_Siliguri({ subsets: ["latin", "bengali"], weight: ["400", "500", "600", "700"], preload: false })
const baloo = Baloo_Da_2({ subsets: ["latin", "bengali"], preload: false })

export const FONT_FAMILIES: Record<string, string> = Object.fromEntries(
  Object.entries({ poppins, nunito, playfair, hind, baloo }).map(([id, f]) => [id, f.style.fontFamily]),
)
