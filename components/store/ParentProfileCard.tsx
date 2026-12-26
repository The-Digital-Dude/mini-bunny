"use client"

import { useState } from "react"
import { useParentProfile, BabyGender, FitPreference, BabyChild } from "@/hooks/useParentProfile"
import { BunnyIcon } from "@/components/store/BunnyLogo"
import {
  Calendar,
  Sparkles,
  Heart,
  Baby,
  Edit2,
  Check,
  RotateCcw,
  ShoppingBag,
  ArrowRight,
  Plus,
  Trash2,
  Gift,
} from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"
import AuthPromptModal from "@/components/store/AuthPromptModal"

export default function ParentProfileCard({ compact = false }: { compact?: boolean }) {
  const {
    children,
    activeChild,
    activeChildId,
    setActiveChild,
    addChild,
    updateChild,
    removeChild,
    isLoaded,
    hasProfile,
    isAuthenticated,
    showAuthModal,
    setShowAuthModal,
  } = useParentProfile()

  const [isAddingNew, setIsAddingNew] = useState(false)
  const [editingChildId, setEditingChildId] = useState<string | null>(null)

  // Form State
  const [formName, setFormName] = useState("")
  const [formBirthday, setFormBirthday] = useState("")
  const [formGender, setFormGender] = useState<BabyGender>("Surprise")
  const [formFit, setFormFit] = useState<FitPreference>("standard")
  const [formNotes, setFormNotes] = useState("")

  const startAdd = () => {
    if (!isAuthenticated) {
      setShowAuthModal(true)
      return
    }
    setFormName("")
    setFormBirthday("")
    setFormGender("Surprise")
    setFormFit("standard")
    setFormNotes("")
    setIsAddingNew(true)
    setEditingChildId(null)
  }

  const startEdit = (child: BabyChild) => {
    setFormName(child.babyName)
    setFormBirthday(child.birthday)
    setFormGender(child.gender)
    setFormFit(child.fitPreference || "standard")
    setFormNotes(child.parentNotes || "")
    setEditingChildId(child.id)
    setIsAddingNew(false)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim() || !formBirthday) {
      toast.error("Please enter baby's name and birthdate")
      return
    }

    if (editingChildId) {
      updateChild(editingChildId, {
        babyName: formName,
        birthday: formBirthday,
        gender: formGender,
        fitPreference: formFit,
        parentNotes: formNotes,
      })
      toast.success(`Updated ${formName}'s profile! ✨`)
      setEditingChildId(null)
    } else {
      const created = addChild({
        babyName: formName,
        birthday: formBirthday,
        gender: formGender,
        fitPreference: formFit,
        parentNotes: formNotes,
      })
      if (created) {
        toast.success(`Added ${created.babyName} to your family! +100 VIP Points (৳50 value) 🎁`)
        setIsAddingNew(false)
      }
    }
  }

  if (!isLoaded) {
    return (
      <div className="p-8 bg-white rounded-3xl border border-[var(--c-line,#D4ECFD)] animate-pulse">
        <div className="h-6 w-40 bg-[var(--c-bg,#F8FCFF)] rounded-xl mb-4" />
        <div className="h-4 w-60 bg-[var(--c-bg,#F8FCFF)] rounded-lg" />
      </div>
    )
  }

  // Active child milestone logic
  const currentChild = activeChild || children[0]

  return (
    <div className="bg-white rounded-3xl border border-[var(--c-line,#D4ECFD)] p-6 md:p-8 shadow-sm relative overflow-hidden space-y-6">
      {/* Background Pastel Glow */}
      <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-gradient-to-br from-[var(--c-pink-soft,#FFF0F3)]/50 to-[var(--c-soft,#E3F3FE)]/50 blur-3xl pointer-events-none" />

      {/* Top Banner with VIP Perks */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--c-line,#D4ECFD)]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-heading font-black text-[var(--c-navy,#0D4478)]">
              My Family & Baby Profiles
            </h2>
            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)] border border-[var(--c-pink-light,#F3849B)]/30">
              {children.length} {children.length === 1 ? "Child" : "Children"}
            </span>
          </div>
          <p className="text-xs text-[#55636F] mt-0.5">
            Auto-sizes boutique items & unlocks ৳ rewards on every milestone.
          </p>
        </div>

        {!isAddingNew && !editingChildId && (
          <button
            onClick={startAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--c-blue,#1F74B2)] hover:bg-[var(--c-blue,#1F74B2)] text-white text-xs font-bold rounded-xl transition-all shadow-sm shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Child (+100 Pts / ৳50)</span>
          </button>
        )}
      </div>

      {/* Children Tab Switcher */}
      {children.length > 0 && !isAddingNew && !editingChildId && (
        <div className="flex flex-wrap gap-2">
          {children.map((child) => {
            const isSelected = child.id === activeChildId
            return (
              <button
                key={child.id}
                onClick={() => setActiveChild(child.id)}
                className={`px-4 py-2 rounded-2xl text-xs font-bold border transition-all flex items-center gap-2 ${
                  isSelected
                    ? "bg-[var(--c-navy,#0D4478)] text-white border-[var(--c-navy,#0D4478)] shadow-sm"
                    : "bg-[var(--c-bg,#F8FCFF)] hover:bg-[var(--c-soft,#E3F3FE)] text-[#55636F] border-[var(--c-line,#D4ECFD)]"
                }`}
              >
                <span>{child.gender === "Boy" ? "👦" : child.gender === "Girl" ? "👧" : "👶"}</span>
                <span>{child.babyName}</span>
                <span className={`text-[11px] px-1.5 py-0.2 rounded-md ${isSelected ? "bg-white/20 text-white" : "bg-white text-[var(--c-blue-dark,#17639B)]"}`}>
                  {child.recommendedSize}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* Profile Active View */}
      {currentChild && !isAddingNew && !editingChildId && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Active Child Overview Card */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-[var(--c-bg,#F8FCFF)] via-white to-[var(--c-soft,#E3F3FE)] border border-[var(--c-line,#D4ECFD)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center font-heading font-black text-xl shadow-xs shrink-0 ${
                  currentChild.gender === "Boy"
                    ? "bg-[var(--c-soft,#E3F3FE)] text-[var(--c-blue-dark,#17639B)]"
                    : currentChild.gender === "Girl"
                    ? "bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)]"
                    : "bg-[#F3FAFF] text-[var(--c-blue-dark,#17639B)]"
                }`}
              >
                {currentChild.babyName.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-heading font-black text-[var(--c-navy,#0D4478)]">
                    {currentChild.babyName}
                  </h3>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      currentChild.gender === "Boy"
                        ? "bg-[var(--c-soft,#E3F3FE)] text-[var(--c-blue-dark,#17639B)]"
                        : currentChild.gender === "Girl"
                        ? "bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)]"
                        : "bg-[#F3FAFF] text-[var(--c-blue-dark,#17639B)]"
                    }`}
                  >
                    {currentChild.gender}
                  </span>
                </div>
                <p className="text-xs text-[#55636F] flex items-center gap-1.5 mt-0.5">
                  <Calendar className="w-3.5 h-3.5 text-[var(--c-blue-dark,#17639B)]" />
                  Born {new Date(currentChild.birthday).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => startEdit(currentChild)}
                className="px-3.5 py-1.5 border border-[var(--c-line,#D4ECFD)] hover:bg-white text-[var(--c-navy,#0D4478)] text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5 text-[#55636F]" /> Edit
              </button>
              {children.length > 1 && (
                <button
                  onClick={() => removeChild(currentChild.id)}
                  className="p-2 border border-[var(--c-line,#D4ECFD)] hover:border-red-300 hover:text-red-500 text-[#55636F] rounded-xl transition-colors"
                  title="Remove Profile"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Sizing & Milestones 3-Card Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-[var(--c-bg,#F8FCFF)] rounded-2xl border border-[var(--c-line,#D4ECFD)] space-y-1">
              <span className="text-[11px] font-bold text-[#55636F] uppercase tracking-wider">Current Age</span>
              <p className="text-lg font-heading font-black text-[var(--c-navy,#0D4478)]">{currentChild.calculatedAgeText}</p>
            </div>

            <div className="p-4 bg-[var(--c-soft,#E3F3FE)] rounded-2xl border border-[#D0E8F7] space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[var(--c-blue-dark,#17639B)] uppercase tracking-wider">Recommended Size</span>
                {currentChild.fitPreference === "roomy" && (
                  <span className="text-[11px] font-bold bg-[var(--c-pink,#C4336A)] text-white px-1.5 py-0.2 rounded-md">Roomy Fit</span>
                )}
              </div>
              <p className="text-xl font-mono font-black text-[var(--c-navy,#0D4478)]">{currentChild.recommendedSize}</p>
            </div>

            <div className="p-4 bg-[var(--c-pink-soft,#FFF0F3)] rounded-2xl border border-[#FFCCD5] space-y-1">
              <span className="text-[11px] font-bold text-[var(--c-pink,#C4336A)] uppercase tracking-wider">Milestone Stage</span>
              <p className="text-sm font-bold text-[var(--c-navy,#0D4478)]">
                {currentChild.ageMonths < 6 ? "Weaning & Rolling (6M)" : currentChild.ageMonths < 12 ? "Crawling & First Steps (1Y)" : "Active Toddler (2Y+)"}
              </p>
            </div>
          </div>

          {currentChild.parentNotes && (
            <div className="p-4 bg-[var(--c-bg,#F8FCFF)] rounded-2xl border border-[var(--c-line,#D4ECFD)] text-xs text-[#55636F]">
              <span className="font-bold text-[var(--c-navy,#0D4478)] block mb-1">Parent Preferences:</span>
              {currentChild.parentNotes}
            </div>
          )}

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link
              href={`/shop?size=${encodeURIComponent(currentChild.recommendedSize)}`}
              className="flex-1 py-3.5 bg-[var(--c-blue,#1F74B2)] hover:bg-[var(--c-blue,#1F74B2)] text-white font-bold text-xs rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Shop Curated Outfits in Size {currentChild.recommendedSize}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/size-guide"
              className="py-3.5 px-5 border border-[var(--c-line,#D4ECFD)] hover:bg-[var(--c-bg,#F8FCFF)] text-[var(--c-navy,#0D4478)] font-bold text-xs rounded-2xl transition-colors flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--c-pink,#C4336A)]" />
              <span>Size Calculator</span>
            </Link>
          </div>
        </div>
      )}

      {/* Form View (Add / Edit) */}
      {(isAddingNew || editingChildId || children.length === 0) && (
        <form onSubmit={handleSave} className="space-y-4 bg-[var(--c-bg,#F8FCFF)] p-5 rounded-2xl border border-[var(--c-line,#D4ECFD)] animate-in fade-in">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--c-line,#D4ECFD)]">
            <h3 className="font-bold text-sm text-[var(--c-navy,#0D4478)]">
              {editingChildId ? "Edit Baby Profile" : "Add New Baby Profile"}
            </h3>
            {children.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setIsAddingNew(false)
                  setEditingChildId(null)
                }}
                className="text-xs text-[#55636F] hover:text-[var(--c-navy,#0D4478)]"
              >
                Cancel
              </button>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[var(--c-navy,#0D4478)]">Baby's Name / Nickname *</label>
            <input
              type="text"
              required
              placeholder="e.g. Aria, Liam, Little Angel"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-[var(--c-line,#D4ECFD)] rounded-xl text-xs focus:outline-none focus:border-[var(--c-blue,#1F74B2)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--c-navy,#0D4478)]">Birthday or Due Date *</label>
              <input
                type="date"
                required
                value={formBirthday}
                onChange={(e) => setFormBirthday(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[var(--c-line,#D4ECFD)] rounded-xl text-xs focus:outline-none focus:border-[var(--c-blue,#1F74B2)]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--c-navy,#0D4478)]">Gender</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(["Boy", "Girl", "Surprise"] as BabyGender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setFormGender(g)}
                    className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                      formGender === g
                        ? "bg-[var(--c-blue,#1F74B2)] text-white border-[var(--c-blue,#1F74B2)]"
                        : "bg-white text-[#55636F] border-[var(--c-line,#D4ECFD)] hover:bg-[var(--c-bg,#F8FCFF)]"
                    }`}
                  >
                    {g === "Boy" ? "👦 Boy" : g === "Girl" ? "👧 Girl" : "✨ Surprise"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[var(--c-navy,#0D4478)]">Fit Preference</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: "slim", label: "Slim Fit" },
                { key: "standard", label: "True to Size" },
                { key: "roomy", label: "Roomy (+1 Size)" },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFormFit(f.key as FitPreference)}
                  className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                    formFit === f.key
                      ? "bg-[var(--c-pink,#C4336A)] text-white border-[var(--c-pink-light,#F3849B)]"
                      : "bg-white text-[#55636F] border-[var(--c-line,#D4ECFD)]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[var(--c-navy,#0D4478)]">Special Notes / Sensitivities (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Sensitive to synthetic tags, loves soft pastel tones"
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-[var(--c-line,#D4ECFD)] rounded-xl text-xs focus:outline-none focus:border-[var(--c-blue,#1F74B2)]"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 py-3 bg-[var(--c-blue,#1F74B2)] hover:bg-[var(--c-blue,#1F74B2)] text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{editingChildId ? "Save Profile Changes" : "Save & Earn 100 VIP Points (৳50)"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Dedicated Auth Gate Modal */}
      <AuthPromptModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        redirectUrl="/account"
      />
    </div>
  )
}
