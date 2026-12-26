"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { useEffect, useState } from "react"
import { useStoreInfo } from "@/components/store/StoreInfo"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

export default function LoginPage() {
  const router = useRouter()
  const { providers, signIn } = useStoreInfo()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState<"google" | "facebook" | null>(null)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error")) setError("Sign-in did not complete. Please try again.")
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)

    const supabase = createClient()
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password })

    setLoading(false)

    if (signInError || !data.session) {
      setError(/banned/i.test(signInError?.message ?? "") ? "This account is locked. Please contact us." : "Invalid email or password.")
      toast.error("Login failed. Please check your credentials.")
    } else {
      toast.success("Welcome back!")
      router.refresh()
      const role = (data.user.app_metadata as { role?: string } | undefined)?.role
      // only same-site paths, so a crafted link cannot send people elsewhere
      const back = new URLSearchParams(window.location.search).get("callbackUrl") ?? ""
      const safe = /^\/(?![\/\\])/.test(back) ? back : ""
      router.push(safe || (role === "ADMIN" ? "/admin" : role === "STAFF" ? "/staff" : "/account"))
    }
  }

  async function handleOAuth(provider: "google" | "facebook") {
    setOauthLoading(provider)
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    })
  }

  return (
    <div className="min-h-[80vh] flex flex-col md:flex-row">

      {/* Form Side */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 md:p-12 lg:p-24 bg-bunny-surface">
        <div className="w-full max-w-md space-y-8">

          <div className="text-center md:text-left">
            <h1 className="text-3xl md:text-4xl font-heading font-bold text-bunny-navy mb-2">Welcome Back</h1>
            <p className="text-sm text-bunny-text-muted">Enter your details to access your Mini Bunny account.</p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-bunny-text-muted">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-bunny-muted border border-transparent focus:border-bunny-blue focus:bg-white rounded-lg px-4 py-3 text-sm outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-widest text-bunny-text-muted">Password</label>
                <Link href="/forgot-password" className="text-xs text-bunny-text-muted hover:text-bunny-navy underline underline-offset-4 transition-colors">Forgot?</Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-bunny-muted border border-transparent focus:border-bunny-blue focus:bg-white rounded-lg px-4 py-3 text-sm outline-none transition-all"
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 font-medium">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 mt-4 bg-bunny-navy text-white font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-bunny-blue hover:shadow-lg hover:shadow-bunny-blue/20 transition-all duration-300 rounded-full text-xs disabled:opacity-50"
            >
              {loading ? "Signing In..." : <> Sign In <ArrowRight className="w-4 h-4" /> </>}
            </button>
          </form>

          {providers.length > 0 && (<>
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-bunny-border" />
            <span className="text-[11px] uppercase tracking-widest text-bunny-text-muted">Or continue with</span>
            <div className="flex-1 h-px bg-bunny-border" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {providers.includes("google") && (
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              disabled={oauthLoading !== null}
              className="py-3 border border-bunny-border rounded-full text-xs font-bold flex items-center justify-center gap-2 hover:border-bunny-navy transition-colors disabled:opacity-50"
            >
              {oauthLoading === "google" ? "Redirecting..." : "Google"}
            </button>
            )}
            {providers.includes("facebook") && (
            <button
              type="button"
              onClick={() => handleOAuth("facebook")}
              disabled={oauthLoading !== null}
              className="py-3 border border-bunny-border rounded-full text-xs font-bold flex items-center justify-center gap-2 hover:border-bunny-navy transition-colors disabled:opacity-50"
            >
              {oauthLoading === "facebook" ? "Redirecting..." : "Facebook"}
            </button>
            )}
          </div>
          </>)}

          <p className="text-center text-sm text-bunny-text-muted pt-4 border-t border-bunny-border">
            Don't have an account? <Link href="/register" className="font-bold text-bunny-navy hover:text-bunny-blue transition-colors">Sign up</Link>
          </p>

        </div>
      </div>

      {/* Image Side */}
      <div className="hidden md:block w-1/2 relative bg-[var(--c-navy,#0D4478)] overflow-hidden">
        {signIn.loginImage && <img src={signIn.loginImage} alt="" className="absolute inset-0 w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-black/25" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <h2 className="text-3xl md:text-4xl font-heading font-bold mb-3">{signIn.loginTitle}</h2>
          <p className="text-base text-gray-100">{signIn.loginText}</p>
        </div>
      </div>

    </div>
  )
}
