import { useState, useEffect } from "react"
import { X, Ruler, Sparkles } from "lucide-react"
import { useStoreInfo } from "@/components/store/StoreInfo"
import { BabyAssistantWidget } from "@/components/store/SizeQuiz"

type SizeGuide = {
  unit: string
  columns: string[]
  rows: string[][]
  notes: string | null
}

export default function SizeGuideModal({ categoryId, sizeChartImage }: { categoryId: string; sizeChartImage?: string | null }) {
  const { sizes } = useStoreInfo()
  const [open, setOpen] = useState(false)
  const [guide, setGuide] = useState<SizeGuide | null>(null)
  const [activeTab, setActiveTab] = useState<"assistant" | "chart">("assistant")

  useEffect(() => {
    if (open && !guide) {
      fetch(`/api/admin/size-guide?categoryId=${categoryId}`)
        .then(r => r.json())
        .then(d => { if (d && d.columns) setGuide(d) })
        .catch(() => {})
    }
  }, [open, categoryId, guide])

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-xs text-[var(--c-blue-dark,#17639B)] underline underline-offset-4 hover:text-[var(--c-blue,#1F74B2)] transition-colors flex items-center gap-1 font-semibold"
      >
        <Sparkles className="w-3.5 h-3.5" /> Size Guide & Assistant
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--c-line,#D4ECFD)]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("assistant")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    activeTab === "assistant"
                      ? "bg-[var(--c-blue,#1F74B2)] text-white"
                      : "bg-[var(--c-bg,#F8FCFF)] text-[#55636F] hover:text-[var(--c-navy,#0D4478)]"
                  }`}
                >
                  ✨ Baby Assistant
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("chart")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    activeTab === "chart"
                      ? "bg-[var(--c-blue,#1F74B2)] text-white"
                      : "bg-[var(--c-bg,#F8FCFF)] text-[#55636F] hover:text-[var(--c-navy,#0D4478)]"
                  }`}
                >
                  📏 Size Chart
                </button>
              </div>
              <button onClick={() => setOpen(false)} className="text-[#55636F] hover:text-[var(--c-navy,#0D4478)] transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {activeTab === "assistant" ? (
                <BabyAssistantWidget
                  onSelect={(size) => {
                    const selectorEl = document.getElementById("variant-selector")
                    if (selectorEl) {
                      const btn = Array.from(selectorEl.querySelectorAll("button")).find(b => b.textContent?.trim() === size)
                      if (btn) (btn as HTMLButtonElement).click()
                    }
                    setOpen(false)
                  }}
                />
              ) : (
                <div className="space-y-6">
                  {sizeChartImage && (
                    <div className="rounded-2xl overflow-hidden border border-[var(--c-line,#D4ECFD)]">
                      <img src={sizeChartImage} alt="Size chart" className="w-full object-contain max-h-64" />
                    </div>
                  )}

                  {guide && (
                    <div className="overflow-x-auto rounded-2xl border border-[var(--c-line,#D4ECFD)]">
                      <table className="w-full text-sm">
                        <thead className="bg-[var(--c-bg,#F8FCFF)] border-b border-[var(--c-line,#D4ECFD)]">
                          <tr>
                            {guide.columns.map((col, i) => (
                              <th key={i} className="py-3 px-3.5 text-left text-xs font-bold uppercase tracking-widest text-[var(--c-navy,#0D4478)]">
                                {col} {i > 0 ? `(${guide.unit})` : ""}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {guide.rows.map((row, i) => (
                            <tr key={i} className="border-b border-[var(--c-line,#D4ECFD)] even:bg-[var(--c-bg,#F8FCFF)]/40 hover:bg-[var(--c-soft,#E3F3FE)]/30 transition-colors">
                              {row.map((cell, j) => (
                                <td key={j} className={`py-3 px-3.5 ${j === 0 ? "font-bold text-[var(--c-navy,#0D4478)]" : "text-[#55636F]"}`}>
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {guide?.notes && (
                    <p className="text-xs text-[#55636F] border-t border-[var(--c-line,#D4ECFD)] pt-4 leading-relaxed">{guide.notes}</p>
                  )}

                  {!guide && !sizeChartImage && (
                    <div className="text-sm text-[#55636F] text-center py-4 space-y-1">
                      {sizes.map((r) => <p key={r.size}><strong className="text-[var(--c-navy,#0D4478)]">{r.size}</strong> · {r.weight} · {r.height}</p>)}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
