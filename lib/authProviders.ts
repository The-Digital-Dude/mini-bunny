/** Which social sign-ins are switched on in Supabase, so we only show working buttons. */
export async function getAuthProviders() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      next: { revalidate: 300 },
    })
    const { external = {} } = await res.json()
    return (["google", "facebook"] as const).filter((p) => external[p] === true)
  } catch {
    return []
  }
}
