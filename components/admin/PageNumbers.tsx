import { Button } from "@/components/ui/button"

/** 1 … 3 4 5 … 10: the ends, the current page and its neighbours. */
export default function PageNumbers({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  const shown = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1 || (page <= 3 && p <= 4) || (page >= totalPages - 2 && p >= totalPages - 3)
  )
  return (
    <>
      {shown.map((p, i) => (
        <span key={p} className="flex items-center gap-1">
          {i > 0 && p - shown[i - 1] > 1 && <span className="px-1 text-muted-foreground">…</span>}
          <Button variant={p === page ? "default" : "outline"} size="sm" className="min-w-9" aria-label={`Page ${p}`} aria-current={p === page ? "page" : undefined} onClick={() => p !== page && onPage(p)}>
            {p}
          </Button>
        </span>
      ))}
    </>
  )
}
