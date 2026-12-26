import { Appearance } from "react-native"
import * as SecureStore from "expo-secure-store"

const light = {
  paper: "#F6F8FB", card: "#FFFFFF", ink: "#10243A", muted: "#5B6B7F", line: "#E3EAF2",
  blue: "#1F74B2", navy: "#0D3B66", navySoft: "#BBD3EA", blush: "#F7A1B3", fur: "#FDF0E6",
  green: "#167A52", red: "#B4232F", pink: "#A32450",
  softBlue: "#E4F0FA", softGreen: "#E2F4EC", softRed: "#FCE9EB", softPink: "#FDE8EE",
  /** Filled surfaces that carry white text. */
  brand: "#0D3B66", toast: "#10243A", danger: "#B4232F",
}
// In the dark, "navy" is text on dark surfaces, so it turns light; "brand" stays deep.
const dark: typeof light = {
  paper: "#0C131C", card: "#141E2B", ink: "#E8EEF5", muted: "#93A4B8", line: "#253345",
  blue: "#4FA3E0", navy: "#A9CFF2", navySoft: "#A8C3DE", blush: "#F7A1B3", fur: "#2A2420",
  green: "#5CCB98", red: "#FF8A91", pink: "#F59BB6",
  softBlue: "#1A2D42", softGreen: "#15302A", softRed: "#3A2026", softPink: "#382130",
  brand: "#1C5A8E", toast: "#2B3A4D", danger: "#A8323D",
}

export type Mode = "phone" | "light" | "dark"
const KEY = "mb-theme"
export let mode: Mode = "phone"
try {
  const saved = SecureStore.getItem(KEY)
  if (saved === "light" || saved === "dark") mode = saved
} catch {
  // nothing saved yet
}
export const isDark = () => (mode === "phone" ? Appearance.getColorScheme() === "dark" : mode === "dark")

export const colors = { ...(isDark() ? dark : light) }

const makers: (() => void)[] = []
/** Styles made from the colours, rebuilt when the theme changes. */
export function themed<T extends object>(make: () => T): T {
  const made = { ...make() }
  makers.push(() => Object.assign(made, make()))
  return made
}
export function refreshTheme() {
  Object.assign(colors, isDark() ? dark : light)
  makers.forEach((remake) => remake())
}
export function setMode(next: Mode) {
  mode = next
  SecureStore.setItem(KEY, next)
  refreshTheme()
}
