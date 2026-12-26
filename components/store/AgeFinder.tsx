"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useParentProfile } from "@/hooks/useParentProfile"
import { bandForMonths, monthsOld } from "@/lib/babyAge"

/** A birthday, or a saved baby profile, picks the age group. Nothing typed here is sent anywhere. */
export default function AgeFinder() {
  const router = useRouter()
  const { activeChild } = useParentProfile()
  const [birthday, setBirthday] = useState("")
  const go = (date: string) => date && router.push(`/shop-by-age?age=${bandForMonths(monthsOld(date)).code}`)

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
      {activeChild?.birthday && (
        <button type="button" onClick={() => go(activeChild.birthday)} className="min-h-11 rounded-full bg-[var(--c-pink-soft,#FFF0F3)] px-4 font-bold text-[var(--c-pink,#C4336A)]">
          Show items for {activeChild.babyName}
        </button>
      )}
      <label className="flex items-center gap-2 text-[var(--c-navy,#0D4478)]">
        Baby&apos;s birthday
        <input type="date" value={birthday} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setBirthday(e.target.value)} className="min-h-11 rounded-xl border border-[var(--c-line,#D4ECFD)] bg-white px-3" />
      </label>
      <button type="button" disabled={!birthday} onClick={() => go(birthday)} className="min-h-11 rounded-full bg-[var(--c-navy,#0D4478)] px-5 font-bold text-white disabled:opacity-40">Show</button>
    </div>
  )
}
