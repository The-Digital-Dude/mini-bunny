"use client"

import { useEffect, useState } from "react"

/** Time left until `ends` (a timestamp). Hides its whole section once it has passed. */
export default function Countdown({ ends }: { ends: number }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  if (now === null) return <div className="h-[68px]" />
  const left = Math.max(0, Math.floor((ends - now) / 1000))
  if (!left) return <p className="text-sm font-bold">This offer has ended.</p>
  const parts = [["Days", Math.floor(left / 86400)], ["Hours", Math.floor(left / 3600) % 24], ["Min", Math.floor(left / 60) % 60], ["Sec", left % 60]] as const
  return (
    <div className="flex justify-center gap-2" role="timer">
      {parts.map(([label, value]) => (
        <div key={label} className="min-w-16 rounded-2xl bg-white px-3 py-2 text-[var(--c-navy,#0D4478)] shadow-sm">
          <p className="font-heading text-2xl font-black tabular-nums">{String(value).padStart(2, "0")}</p>
          <p className="text-[11px] font-bold">{label}</p>
        </div>
      ))}
    </div>
  )
}
