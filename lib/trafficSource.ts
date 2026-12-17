// Classify where a visitor came from. Pure functions, usable on server and client.

export type TrafficSource =
  | "FACEBOOK_ADS"
  | "GOOGLE_ADS"
  | "OTHER_ADS"
  | "ORGANIC_SEARCH"
  | "FACEBOOK"
  | "OTHER_SOCIAL"
  | "REFERRAL"
  | "DIRECT"

export const SOURCE_LABEL: Record<TrafficSource, string> = {
  FACEBOOK_ADS: "Facebook / Instagram ads",
  GOOGLE_ADS: "Google ads",
  OTHER_ADS: "Other paid ads",
  ORGANIC_SEARCH: "Organic search",
  FACEBOOK: "Facebook / Instagram (organic)",
  OTHER_SOCIAL: "Other social",
  REFERRAL: "Other websites",
  DIRECT: "Direct",
}

export const SOURCE_ORDER: TrafficSource[] = [
  "FACEBOOK_ADS",
  "GOOGLE_ADS",
  "OTHER_ADS",
  "ORGANIC_SEARCH",
  "FACEBOOK",
  "OTHER_SOCIAL",
  "REFERRAL",
  "DIRECT",
]

const PAID_MEDIUMS = ["cpc", "ppc", "paid", "paidsocial", "paid_social", "paid-social", "display", "cpm", "ads", "ad"]
const SEARCH_HOSTS = ["google.", "bing.", "yahoo.", "duckduckgo.", "baidu.", "yandex.", "ecosia.", "search.brave."]
const FACEBOOK_HOSTS = ["facebook.", "fb.com", "fb.me", "instagram.", "messenger.com"]
const SOCIAL_HOSTS = ["youtube.", "youtu.be", "tiktok.", "twitter.", "x.com", "t.co", "pinterest.", "linkedin.", "lnkd.in", "wa.me", "whatsapp.", "reddit.", "t.me", "telegram."]

const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "")
  } catch {
    return ""
  }
}
const hostHas = (host: string, list: string[]) => list.some((h) => host.includes(h))
const isFacebookName = (s: string) => /^(facebook|fb|instagram|ig|meta|messenger)/.test(s)
const isGoogleName = (s: string) => /^(google|youtube|yt|adwords|gads)/.test(s)

export type TrafficInfo = {
  source: TrafficSource
  medium: string
  campaign: string
  referrerHost: string
}

/**
 * Paid traffic is recognised by utm_medium=cpc/paid/… or a Google click id (gclid).
 * fbclid alone is NOT treated as an ad, because Facebook adds it to organic link clicks too —
 * so tag Facebook ads with utm_medium=paid (see the note on the traffic report).
 */
export function classifyTraffic(input: { referrer: string; params: URLSearchParams; ownHost?: string }): TrafficInfo {
  const p = input.params
  const utmSource = (p.get("utm_source") || "").toLowerCase()
  const utmMedium = (p.get("utm_medium") || "").toLowerCase()
  const campaign = p.get("utm_campaign") || ""
  let refHost = hostOf(input.referrer)
  if (input.ownHost && refHost === input.ownHost.replace(/^www\./, "")) refHost = ""

  const base = { medium: utmMedium, campaign, referrerHost: refHost }

  const paid = PAID_MEDIUMS.includes(utmMedium) || !!p.get("gclid")
  if (paid) {
    if (p.get("gclid") || isGoogleName(utmSource) || hostHas(refHost, ["google."])) return { ...base, source: "GOOGLE_ADS" }
    if (isFacebookName(utmSource) || hostHas(refHost, FACEBOOK_HOSTS)) return { ...base, source: "FACEBOOK_ADS" }
    return { ...base, source: "OTHER_ADS" }
  }

  if (utmMedium === "organic" || hostHas(refHost, SEARCH_HOSTS)) return { ...base, source: "ORGANIC_SEARCH" }
  if (isFacebookName(utmSource) || hostHas(refHost, FACEBOOK_HOSTS)) return { ...base, source: "FACEBOOK" }
  if (hostHas(refHost, SOCIAL_HOSTS) || ["youtube", "tiktok", "twitter", "pinterest", "linkedin", "whatsapp"].includes(utmSource)) {
    return { ...base, source: "OTHER_SOCIAL" }
  }
  if (refHost) return { ...base, source: "REFERRAL" }
  return { ...base, source: "DIRECT" }
}
