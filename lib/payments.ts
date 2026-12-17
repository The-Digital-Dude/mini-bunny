/** Payment.gatewayResponse has been saved both as a JSON string and as an object. */
export function gatewayData(value: unknown): Record<string, any> {
  if (typeof value === "string") {
    try { return JSON.parse(value) } catch { return {} }
  }
  return (value as Record<string, any>) ?? {}
}
