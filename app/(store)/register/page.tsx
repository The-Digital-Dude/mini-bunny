"use client"

import { trackCompleteRegistration } from "@/lib/analytics"
import Link from "next/link"
import { ArrowRight, Baby, Sparkles, ChevronDown, ChevronUp } from "lucide-react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import type { BabyGender, FitPreference } from "@/hooks/useParentProfile"
import { useStoreInfo } from "@/components/store/StoreInfo"
import { toast } from "sonner"

export default function RegisterPage() {
  const router = useRouter()
  const { providers, signIn } = useStoreInfo()

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState<"google" | "facebook" | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Optional Baby Profile
  const [includeBaby, setIncludeBaby] = useState(false)
  const [babyName, setBabyName] = useState("")
  const [babyBirthday, setBabyBirthday] = useState("")
  const [babyGender, setBabyGender] = useState<BabyGender>("Surprise")
  const [babyFitPref, setBabyFitPref] = useState<FitPreference>("standard")

  async function handleOAuth(provider: "google" | "facebook") {
    setOauthLoading(provider)
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const newErrors: Record<string, string> = {}
    if (!name) newErrors.name = "Full Name is required"
    if (!email) newErrors.email = "Email Address is required"
    if (!phone) newErrors.phone = "Phone Number is required"
    if (!password) newErrors.password = "Password is required"
    else if (password.length < 8) newErrors.password = "Password must be at least 8 characters"

    if (includeBaby && (!babyName.trim() || !babyBirthday)) {
      newErrors.baby = "Please provide your baby's name and birthdate, or uncheck the baby profile option"
    }

    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fill in all required fields correctly")
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name, phone } },
      })

      if (error) {
        toast.error(error.message || "Registration failed")
        return
      }
      if (!data.user) {
        toast.error("Registration failed")
        return
      }

      // Supabase hides duplicates by returning a user with no identities
      if (data.user.identities?.length === 0) {
        toast.error("An account with this email already exists. Please sign in.")
        return
      }

      // Create matching Prisma profile
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: data.user.id,
          name,
          email,
          phone,
          babyProfile: includeBaby && babyName ? {
            name: babyName,
            birthday: babyBirthday,
            gender: babyGender,
            fitPreference: babyFitPref,
          } : null,
        }),
      })

      if (!res.ok) {
        const d = await res.json()
        toast.error(d.error || "Failed to set up account")
        return
      }

      const { pointsAwarded } = await res.json()
      trackCompleteRegistration()

      if (data.session) {
        toast.success(`Welcome to Mini Bunny! 🎉${pointsAwarded ? " 100 points added to your account." : ""}`)
        router.push("/account")
        router.refresh()
      } else {
        toast.success("Account created! Check your email to confirm, then sign in.")
        router.push("/login")
      }
    } catch {
      toast.error("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex flex-col md:flex-row-reverse">
      {/* Form Side */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6 md:p-10 lg:p-16 bg-[var(--c-bg,#F8FCFF)]">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)] text-xs font-bold mb-3 border border-[var(--c-pink-light,#F3849B)]/20">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Add your baby's profile and earn 100 points</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-heading font-black text-[var(--c-navy,#0D4478)] mb-1.5">
              Create Parent Account
            </h1>
            <p className="text-xs text-[#55636F]">
              Join Mini Bunny for personalized baby size recommendations, milestone gifts, and ৳ rewards.
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--c-navy,#0D4478)]">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (errors.name) setErrors((prev) => ({ ...prev, name: "" }))
                }}
                placeholder="Your name"
                className={`w-full bg-white border border-[var(--c-line,#D4ECFD)] focus:border-[var(--c-blue,#1F74B2)] rounded-xl px-3.5 py-2.5 text-sm outline-none transition-all shadow-2xs ${
                  errors.name ? "border-red-500" : ""
                }`}
              />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--c-navy,#0D4478)]">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (errors.email) setErrors((prev) => ({ ...prev, email: "" }))
                  }}
                  placeholder="name@example.com"
                  className={`w-full bg-white border border-[var(--c-line,#D4ECFD)] focus:border-[var(--c-blue,#1F74B2)] rounded-xl px-3.5 py-2.5 text-sm outline-none transition-all shadow-2xs ${
                    errors.email ? "border-red-500" : ""
                  }`}
                />
                {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--c-navy,#0D4478)]">
                  Phone (for Delivery)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value)
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }))
                  }}
                  placeholder="01XXXXXXXXX"
                  className={`w-full bg-white border border-[var(--c-line,#D4ECFD)] focus:border-[var(--c-blue,#1F74B2)] rounded-xl px-3.5 py-2.5 text-sm outline-none transition-all shadow-2xs ${
                    errors.phone ? "border-red-500" : ""
                  }`}
                />
                {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--c-navy,#0D4478)]">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (errors.password) setErrors((prev) => ({ ...prev, password: "" }))
                }}
                placeholder="Minimum 8 characters"
                className={`w-full bg-white border border-[var(--c-line,#D4ECFD)] focus:border-[var(--c-blue,#1F74B2)] rounded-xl px-3.5 py-2.5 text-sm outline-none transition-all shadow-2xs ${
                  errors.password ? "border-red-500" : ""
                }`}
              />
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
            </div>

            {/* Optional Collapsible Baby Profile Card */}
            <div className="border border-[var(--c-blue,#1F74B2)]/30 bg-gradient-to-br from-[var(--c-soft,#E3F3FE)] to-[var(--c-pink-soft,#FFF0F3)]/40 rounded-2xl p-3.5 transition-all shadow-2xs">
              <div
                onClick={() => setIncludeBaby(!includeBaby)}
                className="flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-[var(--c-blue,#1F74B2)]/15 flex items-center justify-center text-[var(--c-blue-dark,#17639B)]">
                    <Baby className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[var(--c-navy,#0D4478)] flex items-center gap-1.5">
                      Add Baby Profile
                      <span className="text-[11px] font-extrabold bg-[var(--c-pink,#C4336A)] text-white px-1.5 py-0.2 rounded-full">
                        +100 VIP Pts
                      </span>
                    </p>
                    <p className="text-[11px] text-[#55636F]">
                      Get accurate size picks & birthday treats
                    </p>
                  </div>
                </div>
                <div className="text-[var(--c-blue-dark,#17639B)]">
                  {includeBaby ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </div>

              {includeBaby && (
                <div className="mt-3.5 pt-3 border-t border-[var(--c-line,#D4ECFD)] space-y-3 animate-in fade-in slide-in-from-top-2">
                  <div>
                    <label className="text-[11px] font-bold text-[var(--c-navy,#0D4478)] block mb-1">
                      Baby Name or Nickname
                    </label>
                    <input
                      type="text"
                      value={babyName}
                      onChange={(e) => setBabyName(e.target.value)}
                      placeholder="e.g. Aria, Liam, Little Angel"
                      className="w-full bg-white border border-[var(--c-line,#D4ECFD)] focus:border-[var(--c-blue,#1F74B2)] rounded-xl px-3 py-2 text-xs outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-bold text-[var(--c-navy,#0D4478)] block mb-1">
                        Birthdate / Due Date
                      </label>
                      <input
                        type="date"
                        value={babyBirthday}
                        onChange={(e) => setBabyBirthday(e.target.value)}
                        className="w-full bg-white border border-[var(--c-line,#D4ECFD)] focus:border-[var(--c-blue,#1F74B2)] rounded-xl px-2.5 py-2 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[var(--c-navy,#0D4478)] block mb-1">Gender</label>
                      <div className="grid grid-cols-3 gap-1">
                        {(["Boy", "Girl", "Surprise"] as BabyGender[]).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setBabyGender(g)}
                            className={`py-2 text-[11px] font-bold rounded-xl border transition-all ${
                              babyGender === g
                                ? "bg-[var(--c-blue,#1F74B2)] text-white border-[var(--c-blue,#1F74B2)]"
                                : "bg-white text-[#55636F] border-[var(--c-line,#D4ECFD)]"
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-[var(--c-navy,#0D4478)] block mb-1">Fit Preference</label>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { key: "slim", label: "Slim" },
                        { key: "standard", label: "True to Size" },
                        { key: "roomy", label: "Roomy (+1 Size)" },
                      ].map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => setBabyFitPref(f.key as FitPreference)}
                          className={`py-1.5 text-[11px] font-bold rounded-xl border transition-all ${
                            babyFitPref === f.key
                              ? "bg-[var(--c-pink,#C4336A)] text-white border-[var(--c-pink-light,#F3849B)]"
                              : "bg-white text-[#55636F] border-[var(--c-line,#D4ECFD)]"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {errors.baby && <p className="text-[11px] text-red-500">{errors.baby}</p>}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 mt-4 bg-[var(--c-navy,#0D4478)] hover:bg-[var(--c-blue,#1F74B2)] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 rounded-2xl shadow-md hover:shadow-lg transition-all disabled:opacity-50"
            >
              {loading ? (
                "Creating Account..."
              ) : (
                <>
                  <span>Create Account & Join VIP Club</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {providers.length > 0 && (<>
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-[var(--c-line,#D4ECFD)]" />
            <span className="text-[11px] uppercase tracking-widest text-[#55636F]">Or continue with</span>
            <div className="flex-1 h-px bg-[var(--c-line,#D4ECFD)]" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {providers.includes("google") && (
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              disabled={oauthLoading !== null}
              className="py-2.5 border border-[var(--c-line,#D4ECFD)] bg-white hover:bg-[var(--c-bg,#F8FCFF)] rounded-xl text-xs font-bold text-[var(--c-navy,#0D4478)] flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {oauthLoading === "google" ? "Redirecting..." : "Google"}
            </button>
            )}
            {providers.includes("facebook") && (
            <button
              type="button"
              onClick={() => handleOAuth("facebook")}
              disabled={oauthLoading !== null}
              className="py-2.5 border border-[var(--c-line,#D4ECFD)] bg-white hover:bg-[var(--c-bg,#F8FCFF)] rounded-xl text-xs font-bold text-[var(--c-navy,#0D4478)] flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {oauthLoading === "facebook" ? "Redirecting..." : "Facebook"}
            </button>
            )}
          </div>
          </>)}

          <p className="text-center text-xs text-[#55636F] pt-3 border-t border-[var(--c-line,#D4ECFD)]">
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-[var(--c-blue-dark,#17639B)] hover:underline transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* Image Side */}
      <div className="hidden md:block w-1/2 relative bg-[var(--c-navy,#0D4478)] overflow-hidden">
        {signIn.registerImage && <img src={signIn.registerImage} alt="" className="absolute inset-0 w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--c-navy,#0D4478)]/85 via-[var(--c-navy,#0D4478)]/30 to-transparent" />
        <div className="absolute bottom-10 left-10 right-10 text-white space-y-2">
          <h2 className="text-3xl font-heading font-black">{signIn.registerTitle}</h2>
          <p className="text-xs text-white/80 leading-relaxed max-w-md">{signIn.registerText}
          </p>
        </div>
      </div>
    </div>
  )
}
