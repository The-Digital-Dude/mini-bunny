export const CHANNELS = ["POS", "FACEBOOK", "INSTAGRAM", "WHATSAPP", "PHONE", "WEBSITE", "OTHER"] as const
export type Channel = (typeof CHANNELS)[number]

export const CHANNEL_LABEL: Record<string, string> = {
  POS: "Counter (POS)",
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  WHATSAPP: "WhatsApp",
  PHONE: "Phone call",
  WEBSITE: "Website",
  OTHER: "Other",
}

export const CHANNEL_COLOR: Record<string, string> = {
  POS: "bg-emerald-100 text-emerald-800",
  FACEBOOK: "bg-blue-100 text-blue-800",
  INSTAGRAM: "bg-pink-100 text-pink-800",
  WHATSAPP: "bg-green-100 text-green-800",
  PHONE: "bg-amber-100 text-amber-800",
  WEBSITE: "bg-slate-100 text-slate-700",
  OTHER: "bg-gray-100 text-gray-700",
}
