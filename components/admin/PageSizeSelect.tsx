import { PAGE_SIZES } from "@/lib/pageSize"

export default function PageSizeSelect({ value, onChange }: { value: number; onChange: (size: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Show
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label="Rows per page" className="h-9 rounded-lg border border-input bg-card px-2 text-foreground">
        {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      per page
    </label>
  )
}
