export type WaTemplate = { id: string; name: string; text: string }
export type SmsTemplate = { on: boolean; text: string }
export const SMS_STATUSES = ["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const
export type Messages = { whatsapp: WaTemplate[]; sms: Record<string, SmsTemplate> }

export const PLACEHOLDERS = "{name} {order} {total} {items} {address} {tracking}"

export const DEFAULT_MESSAGES: Messages = {
  whatsapp: [
    { id: "confirm", name: "Confirm order", text: "আসসালামু আলাইকুম {name},\nMini Bunny থেকে বলছি। আপনার অর্ডার {order} (মোট ৳{total}) পেয়েছি।\nপণ্য: {items}\nঠিকানা: {address}\nঅর্ডারটি কনফার্ম করতে YES লিখে জানান।" },
    { id: "shipped", name: "Shipped", text: "{name}, আপনার অর্ডার {order} কুরিয়ারে পাঠানো হয়েছে। ট্র্যাকিং: {tracking}। ডেলিভারির সময় ৳{total} সাথে রাখবেন। ধন্যবাদ!" },
    { id: "hold", name: "On hold", text: "{name}, আপনার অর্ডার {order} আটকে আছে। ডেলিভারি কখন নিতে পারবেন জানাবেন কি?" },
    { id: "exchange", name: "Exchange", text: "{name}, আপনার অর্ডার {order} এর এক্সচেঞ্জ পার্সেল পাঠানো হচ্ছে। ডেলিভারি ম্যানের কাছে পুরনো পণ্যটি ফেরত দিন।" },
  ],
  sms: {
    CONFIRMED: { on: true, text: "Mini Bunny: আপনার অর্ডার {order} কনফার্ম হয়েছে। ধন্যবাদ।" },
    SHIPPED: { on: true, text: "Mini Bunny: অর্ডার {order} পাঠানো হয়েছে। ট্র্যাকিং: {tracking}" },
    DELIVERED: { on: true, text: "Mini Bunny: অর্ডার {order} ডেলিভারি হয়েছে। কেনাকাটার জন্য ধন্যবাদ।" },
    CANCELLED: { on: true, text: "Mini Bunny: আপনার অর্ডার {order} বাতিল করা হয়েছে।" },
  },
}

export function parseMessages(value?: string | null): Messages {
  let v: any = {}
  try {
    v = JSON.parse(value || "{}")
  } catch {}
  const list = Array.isArray(v.whatsapp)
    ? v.whatsapp.slice(0, 20).map((t: any, i: number) => ({ id: String(t.id || i), name: String(t.name || "").slice(0, 40), text: String(t.text || "").slice(0, 1500) })).filter((t: WaTemplate) => t.name && t.text)
    : DEFAULT_MESSAGES.whatsapp
  const sms = Object.fromEntries(SMS_STATUSES.map((s) => {
    const saved = v.sms?.[s]
    return [s, saved ? { on: saved.on !== false, text: String(saved.text || "").slice(0, 500) } : DEFAULT_MESSAGES.sms[s]]
  }))
  return { whatsapp: list, sms }
}

export function fillMessage(text: string, order: any): string {
  const values: Record<string, string> = {
    name: order.shippingName || "",
    order: order.orderNumber || "",
    total: Number(order.total || 0).toLocaleString("en-BD"),
    items: (order.items || []).map((i: any) => `${i.productName} ×${i.quantity}`).join(", "),
    address: order.shippingAddress || "",
    tracking: order.delivery?.trackingCode || "",
  }
  return text.replace(/\{(name|order|total|items|address|tracking)\}/g, (_, k) => values[k])
}
