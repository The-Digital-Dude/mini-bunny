"use client"

import { useState, useRef, useEffect } from "react"
import { useParentProfile, BabyGender, FitPreference } from "@/hooks/useParentProfile"
import { Baby, Plus, Check, ChevronDown, Sparkles, Heart, Trash2, Lock } from "lucide-react"
import AuthPromptModal from "@/components/store/AuthPromptModal"
import { toast } from "sonner"

export default function ChildSwitcher({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const {
    children,
    activeChild,
    activeChildId,
    setActiveChild,
    addChild,
    removeChild,
    isLoaded,
    isAuthenticated,
    showAuthModal,
    setShowAuthModal,
  } = useParentProfile()

  const [isOpen, setIsOpen] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [name, setName] = useState("")
  const [birthday, setBirthday] = useState("")
  const [gender, setGender] = useState<BabyGender>("Surprise")
  const [fitPref, setFitPref] = useState<FitPreference>("standard")
  const containerRef = useRef<HTMLDivElement>(null)

  // Close when clicked outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setShowAddForm(false)
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  if (!isLoaded) return null

  const handleOpenAdd = () => {
    if (!isAuthenticated) {
      setIsOpen(false)
      setShowAuthModal(true)
      return
    }
    setShowAddForm(true)
  }

  const handleAddChild = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAuthenticated) {
      setIsOpen(false)
      setShowAuthModal(true)
      return
    }

    if (!name.trim() || !birthday) {
      toast.error("Please enter your baby's name and birthdate")
      return
    }

    const newChild = addChild({
      babyName: name,
      birthday,
      gender,
      fitPreference: fitPref,
    })

    if (newChild && newChild.babyName) {
      toast.success(`Profile saved for ${newChild.babyName}! +100 VIP Points earned 🎁`)
      setName("")
      setBirthday("")
      setShowAddForm(false)
      setIsOpen(false)
    } else {
      setIsOpen(false)
      setShowAddForm(false)
      setShowAuthModal(true)
    }
  }

  return (
    <>
      <div ref={containerRef} className={`relative inline-block ${className}`}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          title={activeChild?.babyName || "Add baby profile"}
          className={`inline-flex items-center gap-1.5 ${compact ? "px-2.5 py-2" : "px-3 py-1.5"} rounded-full text-xs font-bold transition-all border shadow-xs ${
            activeChild?.babyName
              ? "bg-[var(--c-pink-soft,#FFF0F3)] border-[var(--c-pink-light,#F3849B)]/30 text-[var(--c-pink,#C4336A)] hover:bg-[#FFE3E8]"
              : "bg-[var(--c-bg,#F8FCFF)] border-[var(--c-line,#D4ECFD)] text-[var(--c-navy,#0D4478)] hover:bg-[var(--c-soft,#E3F3FE)] hover:text-[var(--c-blue-dark,#17639B)]"
          }`}
          aria-label="Baby profile"
        >
          <Baby className={compact ? "w-5 h-5" : "w-3.5 h-3.5"} />
          <span className={compact ? (activeChild?.babyName ? "hidden 2xl:inline truncate max-w-[90px]" : "sr-only") : "truncate max-w-[120px] sm:max-w-[160px]"}>
            {activeChild?.babyName ? `${activeChild.babyName} (${activeChild.recommendedSize || "0-3M"})` : "Add Baby Profile"}
          </span>
          <ChevronDown className={`w-3 h-3 opacity-60 ml-0.5 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
        </button>

        {isOpen && (
          <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] p-0 rounded-3xl border border-[var(--c-line,#D4ECFD)] bg-white shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-[var(--c-bg,#F8FCFF)] to-[var(--c-pink-soft,#FFF0F3)] border-b border-[var(--c-line,#D4ECFD)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[var(--c-pink,#C4336A)]" />
                  <span className="font-heading font-black text-xs uppercase tracking-wider text-[var(--c-navy,#0D4478)]">
                    Baby Profiles
                  </span>
                </div>
                <span className="text-[11px] font-extrabold bg-[var(--c-pink,#C4336A)] text-white px-2 py-0.5 rounded-full shadow-2xs">
                  +100 VIP Pts / baby
                </span>
              </div>
              <p className="text-[11px] text-[#55636F] mt-1">
                Personalizes recommended sizes and curated outfits across the boutique.
              </p>
            </div>

            {/* Child List */}
            {!showAddForm && (
              <div className="p-3 space-y-1.5 max-h-64 overflow-y-auto">
                {children.length === 0 ? (
                  <div className="text-center py-5 px-3 text-xs text-[#55636F]">
                    <Baby className="w-8 h-8 text-[#55636F]/40 mx-auto mb-2" />
                    <p className="font-bold text-[var(--c-navy,#0D4478)]">No baby profiles yet</p>
                    <p className="text-[11px] mt-0.5 mb-3">
                      {isAuthenticated
                        ? "Add your little one for smart size picks!"
                        : "Sign in to your parent account to save your baby's milestones!"}
                    </p>
                  </div>
                ) : (
                  children.map((child) => {
                    const isSelected = child.id === activeChildId
                    return (
                      <div
                        key={child.id}
                        onClick={() => {
                          setActiveChild(child.id)
                          setIsOpen(false)
                          toast.success(`Switched boutique size guide to ${child.babyName}`)
                        }}
                        className={`flex items-center justify-between p-2.5 rounded-2xl cursor-pointer transition-all border ${
                          isSelected
                            ? "bg-[var(--c-pink-soft,#FFF0F3)] border-[var(--c-pink-light,#F3849B)]/40 text-[var(--c-navy,#0D4478)]"
                            : "bg-white hover:bg-[var(--c-bg,#F8FCFF)] border-transparent text-[#55636F]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                              child.gender === "Boy"
                                ? "bg-[var(--c-soft,#E3F3FE)] text-[var(--c-blue-dark,#17639B)]"
                                : child.gender === "Girl"
                                ? "bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)]"
                                : "bg-[#F3FAFF] text-[#62A5D6]"
                            }`}
                          >
                            {child.babyName.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-bold text-xs text-[var(--c-navy,#0D4478)] truncate">{child.babyName}</p>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[var(--c-pink,#C4336A)] shrink-0" />}
                            </div>
                            <p className="text-[11px] text-[#55636F]">
                              {child.calculatedAgeText} · Size <span className="font-bold text-[var(--c-blue-dark,#17639B)]">{child.recommendedSize}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          {children.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                removeChild(child.id)
                              }}
                              className="p-1 hover:text-red-500 text-[#55636F]/50 transition-colors"
                              title="Remove profile"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })
                )}

                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="w-full mt-2 py-2.5 px-3 border border-dashed border-[var(--c-blue,#1F74B2)]/40 hover:border-[var(--c-blue,#1F74B2)] bg-[var(--c-soft,#E3F3FE)]/50 hover:bg-[var(--c-soft,#E3F3FE)] text-[var(--c-blue-dark,#17639B)] rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  {isAuthenticated ? (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Another Child (+100 Pts)</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Sign In to Add Baby Profile (+100 Pts)</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Add Child Form (Authenticated Only) */}
            {showAddForm && isAuthenticated && (
              <form onSubmit={handleAddChild} className="p-4 space-y-3 bg-[var(--c-bg,#F8FCFF)]">
                <div className="flex items-center justify-between pb-1 border-b border-[var(--c-line,#D4ECFD)]">
                  <span className="text-xs font-bold text-[var(--c-navy,#0D4478)]">New Baby Profile</span>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="text-[11px] text-[#55636F] hover:text-[var(--c-navy,#0D4478)]"
                  >
                    Cancel
                  </button>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[var(--c-navy,#0D4478)] block mb-1">Baby Name or Nickname</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aria, Liam, Little Angel"
                    required
                    className="w-full px-3 py-2 text-xs bg-white rounded-xl border border-[var(--c-line,#D4ECFD)] focus:outline-none focus:border-[var(--c-blue,#1F74B2)]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[var(--c-navy,#0D4478)] block mb-1">Birthdate or Due Date</label>
                  <input
                    type="date"
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs bg-white rounded-xl border border-[var(--c-line,#D4ECFD)] focus:outline-none focus:border-[var(--c-blue,#1F74B2)]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[var(--c-navy,#0D4478)] block mb-1">Gender</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["Boy", "Girl", "Surprise"] as BabyGender[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={`py-1.5 text-xs font-bold rounded-xl border transition-all ${
                          gender === g
                            ? "bg-[var(--c-blue,#1F74B2)] text-white border-[var(--c-blue,#1F74B2)]"
                            : "bg-white text-[#55636F] border-[var(--c-line,#D4ECFD)] hover:bg-[var(--c-bg,#F8FCFF)]"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[var(--c-navy,#0D4478)] block mb-1">Fit Preference</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { key: "slim", label: "Slim" },
                      { key: "standard", label: "True Size" },
                      { key: "roomy", label: "Roomy (+1 Size)" },
                    ].map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setFitPref(f.key as FitPreference)}
                        className={`py-1.5 text-[11px] font-bold rounded-xl border transition-all ${
                          fitPref === f.key
                            ? "bg-[var(--c-pink,#C4336A)] text-white border-[var(--c-pink-light,#F3849B)]"
                            : "bg-white text-[#55636F] border-[var(--c-line,#D4ECFD)] hover:bg-[var(--c-bg,#F8FCFF)]"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[var(--c-blue,#1F74B2)] hover:bg-[#3B82B8] text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5"
                >
                  <Heart className="w-3.5 h-3.5 fill-white" />
                  <span>Save & Earn 100 VIP Points</span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Dedicated Auth Gate Modal */}
      <AuthPromptModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        redirectUrl="/account"
      />
    </>
  )
}
