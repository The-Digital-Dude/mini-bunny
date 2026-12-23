// In the browser, show dates in Bangladesh time even when the device is set to another zone.
// A call that names its own timeZone keeps it.
for (const name of ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"] as const) {
  const original = Date.prototype[name]
  Date.prototype[name] = function (this: Date, locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) {
    return original.call(this, locales, { timeZone: "Asia/Dhaka", ...options })
  }
}
