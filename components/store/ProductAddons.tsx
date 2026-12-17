"use client"

import { useEffect, useState } from "react"
import { useAddonStore } from "@/store/useAddonStore"
import { Plus, Minus } from "lucide-react"

function parseOptions(raw: any): any[] {
  if (Array.isArray(raw)) return raw
  try { return JSON.parse(raw) } catch { return [] }
}

type Addon = {
  id: string
  label: string
  type: string
  options: any
  priceModifier: number | string
  isRequired: boolean
}

export default function ProductAddons({ addons, productId }: { addons: any[]; productId: string }) {
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [selectValues, setSelectValues] = useState<Record<string, string>>({})

  const total = addons
    .filter((a) => selected[a.id])
    .reduce((s, a) => s + Number(a.priceModifier), 0)

  const setPicked = useAddonStore((s) => s.setPicked)
  useEffect(() => {
    setPicked(productId, addons.filter((a) => selected[a.id]).map((a) => ({
      id: a.id, value: selectValues[a.id], label: a.label, price: Number(a.priceModifier),
    })))
  }, [selected, selectValues, addons, productId, setPicked])

  return (
    <div className="mt-6 space-y-3">
      <h3 className="text-xs font-bold uppercase tracking-widest text-bunny-text-muted">Add-ons</h3>
      {addons.map((addon) => (
        <div
          key={addon.id}
          className={`border rounded-xl p-4 transition-all cursor-pointer ${selected[addon.id] ? "border-bunny-navy bg-bunny-muted/20" : "border-bunny-border hover:border-bunny-navy/30"}`}
          onClick={() => setSelected({ ...selected, [addon.id]: !selected[addon.id] })}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${selected[addon.id] ? "bg-bunny-navy border-bunny-navy" : "border-bunny-border"}`}>
                {selected[addon.id] && <Plus className="w-3 h-3 text-white" strokeWidth={3} />}
              </div>
              <div>
                <p className="font-semibold text-sm">{addon.label}</p>
              </div>
            </div>
            <span className="font-mono font-bold text-sm shrink-0 ml-2">+৳{Number(addon.priceModifier).toLocaleString()}</span>
          </div>
          {selected[addon.id] && addon.type === "SELECT" && parseOptions(addon.options).length > 0 && (
            <div className="mt-3 pt-3 border-t border-bunny-border" onClick={(e) => e.stopPropagation()}>
              <select
                value={selectValues[addon.id] || ""}
                onChange={(e) => setSelectValues({ ...selectValues, [addon.id]: e.target.value })}
                className="w-full bg-white border border-bunny-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-bunny-blue"
              >
                <option value="">Select option…</option>
                {parseOptions(addon.options).map((opt: any) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      ))}
      {total > 0 && (
        <p className="text-sm text-bunny-text-muted">
          Add-ons total: <span className="font-bold text-bunny-navy">+৳{total.toLocaleString()}</span>
        </p>
      )}
    </div>
  )
}
