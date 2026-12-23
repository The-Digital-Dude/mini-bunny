// Wording and timing of abandoned cart reminders, editable in Admin → Settings.
export const CART_REMINDER_DEFAULTS = {
  abandoned_email1_hours: "1",
  abandoned_email1_subject: "Your baby bag is waiting",
  abandoned_email1_note: "Your items won't stay reserved for long.",
  abandoned_email2_hours: "24",
  abandoned_email2_subject: "Still thinking it over, {name}?",
  abandoned_email2_note: "Use code {coupon} for {discount} on your order.",
  abandoned_sms_hours: "2",
  abandoned_sms_message: "Mini Bunny: you left {items} in your cart. Complete your order: {link}",
  abandoned_whatsapp_message: "Hi {name}, you left {items} (৳{total}) in your Mini Bunny cart. Complete your order here: {link}",
}

export type CartReminderKey = keyof typeof CART_REMINDER_DEFAULTS

/** Saved values over the defaults; a blank box means "use the default". */
export function cartReminderSettings(rows: { key: string; value: string }[]) {
  const out = { ...CART_REMINDER_DEFAULTS }
  for (const r of rows) if (r.key in out && r.value.trim()) out[r.key as CartReminderKey] = r.value
  return out
}

export function fillReminder(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m)
}

export function itemSummary(items: { name?: string }[]) {
  const first = items[0]?.name ? String(items[0].name).slice(0, 60) : "your items"
  return items.length > 1 ? `${first} + ${items.length - 1} more` : first
}
