"use client"

import { useState } from "react"
import { Sparkles, Ruler, Weight, Calendar, Check, RotateCcw, ArrowRight, X } from "lucide-react"
import { BunnyIcon } from "./BunnyLogo"
import { useStoreInfo, type SizeRow } from "./StoreInfo"

export type BabyAssistantInput = {
  ageMonths: number
  weightKg: number
  heightCm?: number
}

export type BabySizeRecommendation = {
  sizeCode: string
  sizeLabel: string
  fitNote: string
  ageRange: string
  weightRange: string
  heightRange: string
}

/** The largest size whose weight, height or age mark the baby has reached. */
export function calculateBabySize({ ageMonths, weightKg, heightCm }: BabyAssistantInput, rows: SizeRow[]): BabySizeRecommendation | null {
  const reached = (min: string, value?: number) => Number(min) > 0 && !!value && value >= Number(min)
  const row = [...rows].reverse().find((r) => reached(r.minKg, weightKg) || reached(r.minCm, heightCm) || reached(r.minMonths, ageMonths)) ?? rows[0]
  if (!row) return null
  return { sizeCode: row.size, sizeLabel: row.age || row.size, fitNote: row.fitNote, ageRange: row.age, weightRange: row.weight, heightRange: row.height }
}

export function BabyAssistantWidget({
  onSelect,
  onFilterShop,
  embedded = false,
}: {
  onSelect?: (size: string) => void
  onFilterShop?: (size: string) => void
  embedded?: boolean
}) {
  const { sizes } = useStoreInfo()
  const [ageMonths, setAgeMonths] = useState<number>(5)
  const [weightKg, setWeightKg] = useState<number>(7.0)
  const [heightCm, setHeightCm] = useState<number>(66)
  const [hasCalculated, setHasCalculated] = useState(false)
  const [result, setResult] = useState<BabySizeRecommendation | null>(null)

  const handleCalculate = () => {
    const rec = calculateBabySize({ ageMonths, weightKg, heightCm }, sizes)
    if (!rec) return
    setResult(rec)
    setHasCalculated(true)
  }

  const handleReset = () => {
    setHasCalculated(false)
    setResult(null)
  }

  return (
    <div className={`w-full bg-white rounded-3xl ${embedded ? "border border-[var(--c-line,#D4ECFD)] p-6 md:p-8 shadow-sm" : "p-6"}`}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-2xl bg-[var(--c-soft,#E3F3FE)] flex items-center justify-center shrink-0">
          <BunnyIcon className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-heading font-extrabold text-lg md:text-xl text-[var(--c-navy,#0D4478)] flex items-center gap-2">
            Mini Bunny Baby Assistant
            <span className="text-[11px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)]">
              Smart Fit
            </span>
          </h3>
          <p className="text-xs text-[#55636F]">
            Accurate size recommendations based on your baby's age, weight, and height.
          </p>
        </div>
      </div>

      {!hasCalculated ? (
        <div className="space-y-6">
          {/* Input 1: Age */}
          <div className="space-y-2.5">
            <div className="flex justify-between items-center text-xs font-bold text-[var(--c-navy,#0D4478)]">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[var(--c-blue-dark,#17639B)]" /> Baby Age
              </span>
              <span className="font-mono text-sm px-2.5 py-0.5 rounded-lg bg-[var(--c-soft,#E3F3FE)] text-[var(--c-blue-dark,#17639B)]">
                {ageMonths < 12 ? `${ageMonths} Months` : `${(ageMonths / 12).toFixed(1)} Years (${ageMonths}m)`}
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="48"
              step="1"
              value={ageMonths}
              onChange={(e) => setAgeMonths(Number(e.target.value))}
              className="w-full accent-[var(--c-blue,#1F74B2)] cursor-pointer"
            />

            {/* Quick Age Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                { label: "Newborn", m: 1 },
                { label: "3 Mo", m: 3 },
                { label: "5 Mo", m: 5 },
                { label: "9 Mo", m: 9 },
                { label: "12 Mo", m: 12 },
                { label: "18 Mo", m: 18 },
                { label: "2 Yrs", m: 24 },
                { label: "3 Yrs", m: 36 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setAgeMonths(p.m)}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-all ${
                    ageMonths === p.m
                      ? "bg-[var(--c-blue,#1F74B2)] text-white border-[var(--c-blue,#1F74B2)]"
                      : "bg-[var(--c-bg,#F8FCFF)] text-[#55636F] border-[var(--c-line,#D4ECFD)] hover:border-[var(--c-blue,#1F74B2)]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Input 2: Weight */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--c-line,#D4ECFD)]">
            <div className="flex justify-between items-center text-xs font-bold text-[var(--c-navy,#0D4478)]">
              <span className="flex items-center gap-1.5">
                <Weight className="w-3.5 h-3.5 text-[var(--c-pink,#C4336A)]" /> Baby Weight
              </span>
              <span className="font-mono text-sm px-2.5 py-0.5 rounded-lg bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)]">
                {weightKg.toFixed(1)} kg
              </span>
            </div>

            <input
              type="range"
              min="2.5"
              max="20"
              step="0.5"
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-full accent-[var(--c-pink-light,#F3849B)] cursor-pointer"
            />

            {/* Quick Weight Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[4.0, 5.5, 7.0, 8.5, 10.0, 12.0, 14.5].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWeightKg(w)}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-all ${
                    weightKg === w
                      ? "bg-[var(--c-pink,#C4336A)] text-white border-[var(--c-pink-light,#F3849B)]"
                      : "bg-[var(--c-bg,#F8FCFF)] text-[#55636F] border-[var(--c-line,#D4ECFD)] hover:border-[var(--c-pink-light,#F3849B)]"
                  }`}
                >
                  {w} kg
                </button>
              ))}
            </div>
          </div>

          {/* Input 3: Height */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--c-line,#D4ECFD)]">
            <div className="flex justify-between items-center text-xs font-bold text-[var(--c-navy,#0D4478)]">
              <span className="flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-[var(--c-blue-dark,#17639B)]" /> Baby Height / Length
              </span>
              <span className="font-mono text-sm px-2.5 py-0.5 rounded-lg bg-[var(--c-soft,#E3F3FE)] text-[var(--c-blue-dark,#17639B)]">
                {heightCm} cm
              </span>
            </div>

            <input
              type="range"
              min="45"
              max="115"
              step="1"
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              className="w-full accent-[var(--c-blue,#1F74B2)] cursor-pointer"
            />
          </div>

          {/* Calculate Button */}
          <button
            type="button"
            onClick={handleCalculate}
            className="w-full py-4 bg-[var(--c-blue,#1F74B2)] hover:bg-[var(--c-blue,#1F74B2)] text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-sm"
          >
            <Sparkles className="w-4 h-4" />
            Find Recommended Size
          </button>
        </div>
      ) : (
        /* Result Screen */
        <div className="space-y-6 text-center animate-in fade-in duration-300">
          <div className="bg-[var(--c-bg,#F8FCFF)] border border-[var(--c-line,#D4ECFD)] rounded-3xl p-6 md:p-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)] font-bold text-xs uppercase tracking-wider">
              ✨ Best Fit Recommendation
            </span>

            <div className="pt-2">
              <p className="text-4xl md:text-5xl font-heading font-black text-[var(--c-navy,#0D4478)] tracking-tight">
                {result?.sizeLabel}
              </p>
              <p className="font-mono text-sm font-bold text-[var(--c-blue-dark,#17639B)] mt-1">
                Size Code: <span className="bg-[var(--c-soft,#E3F3FE)] px-2.5 py-0.5 rounded-md">{result?.sizeCode}</span>
              </p>
            </div>

            <p className="text-xs md:text-sm text-[#55636F] max-w-md mx-auto pt-2 leading-relaxed">
              {result?.fitNote}
            </p>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--c-line,#D4ECFD)] text-[11px] text-[#55636F]">
              <div className="p-2 bg-white rounded-xl border border-[var(--c-line,#D4ECFD)]">
                <p className="font-bold text-[var(--c-navy,#0D4478)]">Age</p>
                <p>{result?.ageRange}</p>
              </div>
              <div className="p-2 bg-white rounded-xl border border-[var(--c-line,#D4ECFD)]">
                <p className="font-bold text-[var(--c-navy,#0D4478)]">Weight</p>
                <p>{result?.weightRange}</p>
              </div>
              <div className="p-2 bg-white rounded-xl border border-[var(--c-line,#D4ECFD)]">
                <p className="font-bold text-[var(--c-navy,#0D4478)]">Length</p>
                <p>{result?.heightRange}</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            {onSelect && result && (
              <button
                type="button"
                onClick={() => onSelect(result.sizeCode)}
                className="flex-1 py-3.5 bg-[var(--c-blue,#1F74B2)] hover:bg-[var(--c-blue,#1F74B2)] text-white font-bold rounded-2xl transition-colors text-sm flex items-center justify-center gap-2 shadow-sm"
              >
                <Check className="w-4 h-4" />
                Select Size {result.sizeCode}
              </button>
            )}

            {onFilterShop && result && (
              <button
                type="button"
                onClick={() => onFilterShop(result.sizeCode)}
                className="flex-1 py-3.5 bg-[var(--c-pink,#C4336A)] hover:bg-[var(--c-pink-light,#F3849B)] text-white font-bold rounded-2xl transition-colors text-sm flex items-center justify-center gap-2 shadow-sm"
              >
                Filter Shop ({result.sizeCode}) <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="py-3.5 px-6 border border-[var(--c-line,#D4ECFD)] hover:bg-[var(--c-bg,#F8FCFF)] text-[var(--c-navy,#0D4478)] font-bold rounded-2xl transition-colors text-sm flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4 text-[#55636F]" />
              Adjust
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function SizeQuiz({
  onSelect,
  buttonText = "Baby Size Assistant",
  variant = "inline",
}: {
  onSelect?: (size: string) => void
  buttonText?: string
  variant?: "inline" | "button" | "pill"
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      {variant === "pill" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--c-soft,#E3F3FE)] hover:bg-[#D8EDF8] text-[var(--c-blue-dark,#17639B)] text-xs font-bold rounded-full transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {buttonText}
        </button>
      ) : variant === "button" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full py-2.5 px-4 bg-[var(--c-bg,#F8FCFF)] hover:bg-[var(--c-soft,#E3F3FE)] border border-[var(--c-line,#D4ECFD)] hover:border-[var(--c-blue,#1F74B2)] text-[var(--c-navy,#0D4478)] text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2"
        >
          <BunnyIcon className="w-4 h-4" />
          {buttonText}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--c-blue-dark,#17639B)] hover:text-[var(--c-blue,#1F74B2)] underline transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {buttonText}
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-lg shadow-2xl rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setOpen(false)}
              className="absolute top-5 right-5 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#55636F] hover:text-[var(--c-navy,#0D4478)] flex items-center justify-center shadow-sm transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <BabyAssistantWidget
              onSelect={(size) => {
                if (onSelect) {
                  onSelect(size)
                } else {
                  const selectorEl = document.getElementById("variant-selector")
                  if (selectorEl) {
                    const btn = Array.from(selectorEl.querySelectorAll("button")).find(
                      (b) => b.textContent?.trim().startsWith(size) || b.textContent?.trim() === size
                    )
                    if (btn) (btn as HTMLButtonElement).click()
                  }
                }
                setOpen(false)
              }}
              onFilterShop={(size) => {
                window.location.href = `/shop?size=${encodeURIComponent(size)}`
              }}
            />
          </div>
        </div>
      )}
    </>
  )
}
