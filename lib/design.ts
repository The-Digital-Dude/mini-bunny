// The shop's look, edited in Admin → Homepage builder → Design. Stored as JSON in the
// `design` setting. Safe to import on the client.

export const COLOURS = [
  ["navy", "Headings and top bar"],
  ["blue", "Buttons and links"],
  ["pink", "Sale and highlights"],
  ["bg", "Page background"],
  ["soft", "Soft panels"],
  ["line", "Borders"],
] as const

export type ColourKey = (typeof COLOURS)[number][0]
export type Colours = Record<ColourKey, string>

export const THEMES: { id: string; name: string; colours: Colours }[] = [
  { id: "mini-bunny", name: "Mini Bunny blue", colours: { navy: "#0D4478", blue: "#1F74B2", pink: "#C4336A", bg: "#F8FCFF", soft: "#E3F3FE", line: "#D4ECFD" } },
  { id: "rose", name: "Rose", colours: { navy: "#6B1E45", blue: "#B03A68", pink: "#C2410C", bg: "#FFF8FA", soft: "#FDE7EF", line: "#F6D5E1" } },
  { id: "mint", name: "Mint", colours: { navy: "#10423B", blue: "#147567", pink: "#C4336A", bg: "#F6FDFB", soft: "#DDF5EE", line: "#C8EBE1" } },
  { id: "lavender", name: "Lavender", colours: { navy: "#33276B", blue: "#5B4BBF", pink: "#B83280", bg: "#FAF9FF", soft: "#ECE9FD", line: "#DDD8F8" } },
  { id: "sand", name: "Sand", colours: { navy: "#4A3426", blue: "#8A5A3B", pink: "#B4385A", bg: "#FDFAF6", soft: "#F5EADF", line: "#EADBCB" } },
  { id: "slate", name: "Charcoal", colours: { navy: "#1F2933", blue: "#3E5C76", pink: "#B8325C", bg: "#FAFBFC", soft: "#ECF0F4", line: "#DBE2E9" } },
]

export const FONTS = [
  ["", "Standard"],
  ["poppins", "Poppins"],
  ["nunito", "Nunito (soft, round)"],
  ["playfair", "Playfair Display (classic)"],
  ["hind", "Hind Siliguri (Bangla friendly)"],
  ["baloo", "Baloo Da 2 (playful, Bangla friendly)"],
] as const

export const CORNERS = [["", "Rounded"], ["soft", "Slightly rounded"], ["square", "Square"]] as const
export const BUTTONS = [["", "Pill"], ["rounded", "Rounded"], ["square", "Square"]] as const

export type Design = Colours & { headingFont: string; textFont: string; corners: string; buttons: string; logo: string; favicon: string }

export const DEFAULT_DESIGN: Design = { ...THEMES[0].colours, headingFont: "", textFont: "", corners: "", buttons: "", logo: "", favicon: "" }

/** Saved text or a posted object → a safe design. Anything odd falls back to the standard look. */
export function parseDesign(raw: unknown): Design {
  let v: any = raw
  if (typeof raw === "string") {
    try { v = JSON.parse(raw) } catch { v = null }
  }
  const pick = (k: keyof Design, ok: (s: string) => boolean) => (typeof v?.[k] === "string" && ok(v[k]) ? (v[k] as string) : DEFAULT_DESIGN[k])
  const hex = (s: string) => /^#[0-9a-fA-F]{6}$/.test(s)
  const from = (list: readonly (readonly [string, string])[]) => (s: string) => list.some(([id]) => id === s)
  const picture = (s: string) => s.length < 500 && /^(\/(?!\/)|https:\/\/)[^"'<>\s]*$/.test(s)
  return {
    ...(Object.fromEntries(COLOURS.map(([k]) => [k, pick(k, hex)])) as Colours),
    headingFont: pick("headingFont", from(FONTS)),
    textFont: pick("textFont", from(FONTS)),
    corners: pick("corners", from(CORNERS)),
    buttons: pick("buttons", from(BUTTONS)),
    logo: pick("logo", picture),
    favicon: pick("favicon", picture),
  }
}

const mix = (colour: string, other: string, share: number) => `color-mix(in srgb, ${colour} ${share}%, ${other})`

/** CSS for the shop. `fonts` maps a font id to its CSS family. Empty for the standard look. */
export function designCss(d: Design, fonts: Record<string, string>) {
  const vars: string[] = []
  const rules: string[] = []
  if (COLOURS.some(([k]) => d[k] !== DEFAULT_DESIGN[k])) {
    vars.push(
      `--c-navy:${d.navy}`, `--c-navy-dark:${mix(d.navy, "#000", 75)}`,
      `--c-blue:${d.blue}`, `--c-blue-dark:${mix(d.blue, "#000", 85)}`,
      `--c-pink:${d.pink}`, `--c-pink-dark:${mix(d.pink, "#000", 88)}`, `--c-pink-light:${mix(d.pink, "#fff", 65)}`, `--c-pink-soft:${mix(d.pink, "#fff", 8)}`,
      `--c-bg:${d.bg}`, `--c-soft:${d.soft}`, `--c-line:${d.line}`,
      `--background:${d.bg}`, `--primary:${d.blue}`, `--ring:${d.blue}`, `--border:${d.line}`, `--input:${d.line}`, `--accent:${d.soft}`, `--accent-foreground:${d.navy}`,
    )
  }
  if (fonts[d.headingFont]) vars.push(`--font-heading:${fonts[d.headingFont]}`)
  if (fonts[d.textFont]) vars.push(`--font-sans:${fonts[d.textFont]}`)
  if (d.corners) {
    const size = d.corners === "square" ? ["0px", "0px", "0px", "0px", "0px"] : ["4px", "6px", "8px", "10px", "12px"]
    vars.push(`--radius:${size[2]}`, `--radius-md:${size[1]}`, `--radius-lg:${size[2]}`, `--radius-xl:${size[3]}`, `--radius-2xl:${size[4]}`, `--radius-3xl:${size[4]}`)
    // the big one-off curves on banners and tiles
    rules.push(`[class*="rounded-["],[class*="rounded-t-["]{border-radius:${size[4]}!important}`)
  }
  if (d.buttons) rules.push(`button.rounded-full,a.rounded-full{border-radius:${d.buttons === "square" ? "0" : "10px"}!important}`)
  return [vars.length ? `html:root{${vars.join(";")}}` : "", ...rules].join("")
}

/** WCAG contrast between two hex colours, 1 to 21. */
export function contrast(a: string, b: string) {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
