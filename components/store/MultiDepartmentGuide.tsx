"use client"

import { useState } from "react"
import { ArrowRight } from "lucide-react"
import Link from "next/link"

const TABS = [
  { key: "clothing", label: "Clothing & Shoes", icon: "👕" },
  { key: "sleep", label: "Swaddles & Sleep", icon: "🌙" },
  { key: "feeding", label: "Bottle Nipples", icon: "🍼" },
  { key: "travel", label: "Carriers & Travel", icon: "🚗" },
]

// Charts and wording come from Admin → Site Content → Size charts.
export default function MultiDepartmentGuide({ content }: { content: any }) {
  const tabs = TABS.filter((t) => content[t.key].length)
  const [picked, setPicked] = useState("clothing")
  const active = tabs.find((t) => t.key === picked)?.key ?? tabs[0]?.key

  return (
    <div className="space-y-10">
      {tabs.length > 0 && (
        <>
          <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPicked(tab.key)}
                className={`px-5 py-3 rounded-2xl text-xs font-bold border transition-all shrink-0 flex items-center gap-2.5 ${
                  active === tab.key ? "bg-[var(--c-navy,#0D4478)] text-white border-[var(--c-navy,#0D4478)] shadow-md" : "bg-white text-[#55636F] border-[var(--c-line,#D4ECFD)] hover:text-[var(--c-navy,#0D4478)]"
                }`}
              >
                <span className="text-base">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5 rounded-3xl bg-white border border-[var(--c-line,#D4ECFD)] shadow-xs space-y-4">
            <div>
              <h3 className="font-heading font-black text-lg text-[var(--c-navy,#0D4478)]">{content[`${active}Title`]}</h3>
              <p className="text-xs text-[#55636F]">{content[`${active}Text`]}</p>
            </div>

            {active === "clothing" ? (
              <div className="overflow-x-auto rounded-2xl border border-[var(--c-line,#D4ECFD)]">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[var(--c-bg,#F8FCFF)] border-b border-[var(--c-line,#D4ECFD)]">
                    <tr>
                      {["Size", "Age", "Weight", "Height / Length", "Chest", "Fit Tip"].map((h) => (
                        <th key={h} className="px-4 py-3 font-bold text-[var(--c-navy,#0D4478)] uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--c-line,#D4ECFD)]">
                    {content.clothing.map((r: any, i: number) => (
                      <tr key={i} className="hover:bg-[var(--c-soft,#E3F3FE)]/40">
                        <td className="px-4 py-3"><span className="px-2.5 py-1 rounded-lg bg-[var(--c-soft,#E3F3FE)] text-[var(--c-blue-dark,#17639B)] font-mono font-bold">{r.size}</span></td>
                        <td className="px-4 py-3 font-semibold text-[var(--c-navy,#0D4478)]">{r.age}</td>
                        <td className="px-4 py-3 text-[#55636F]">{r.weight}</td>
                        <td className="px-4 py-3 text-[#55636F]">{r.height}</td>
                        <td className="px-4 py-3 text-[#55636F]">{r.chest}</td>
                        <td className="px-4 py-3 text-[var(--c-blue-dark,#17639B)] font-medium">{r.tip}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {content[active].map((c: any, i: number) => (
                  <div key={i} className="p-4 rounded-2xl bg-[var(--c-bg,#F8FCFF)] border border-[var(--c-line,#D4ECFD)] space-y-2">
                    {c.tag && <span className="inline-block text-[11px] font-bold bg-white text-[var(--c-blue-dark,#17639B)] px-2 py-0.5 rounded-full border border-[var(--c-line,#D4ECFD)]">{c.tag}</span>}
                    <h4 className="font-bold text-sm text-[var(--c-navy,#0D4478)]">{c.title}</h4>
                    <p className="text-xs text-[#55636F] leading-relaxed">{c.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* 1-Click Shop Department Button */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[var(--c-navy,#0D4478)] to-[var(--c-blue,#1F74B2)] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
        <div>
          <h4 className="font-heading font-black text-lg">Ready to shop your baby&apos;s size?</h4>
          <p className="text-xs text-white/80 mt-0.5">
            Explore babywear, swaddles, feeding essentials and safety gear.
          </p>
        </div>
        <Link
          href="/shop"
          className="px-6 py-3 bg-white hover:bg-[var(--c-bg,#F8FCFF)] text-[var(--c-navy,#0D4478)] font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
        >
          <span>Explore the shop</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  )
}
