// Vercel servers run on UTC. This makes every server-side date, "today" boundary,
// email and invoice use Bangladesh time.
export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") process.env.TZ = "Asia/Dhaka"
}
