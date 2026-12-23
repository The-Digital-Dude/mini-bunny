// The store runs on Bangladesh time, whatever the server's or the visitor's clock zone is.
export const BD_TIME_ZONE = "Asia/Dhaka"

/** YYYY-MM-DD of that moment in Bangladesh (use instead of toISOString for dates). */
export const bdDate = (d: Date = new Date()) => d.toLocaleDateString("en-CA", { timeZone: BD_TIME_ZONE })

/** YYYY-MM-DDTHH:mm in Bangladesh, the format datetime-local inputs take. */
export const bdDateTimeInput = (d: Date = new Date()) =>
  d.toLocaleString("sv-SE", { timeZone: BD_TIME_ZONE }).slice(0, 16).replace(" ", "T")

/** Hour of day (0-23) in Bangladesh. */
export const bdHour = (d: Date = new Date()) =>
  Number(d.toLocaleString("en-GB", { timeZone: BD_TIME_ZONE, hour: "2-digit", hourCycle: "h23" }))
