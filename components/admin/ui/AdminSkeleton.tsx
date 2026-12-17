// Loading skeleton for admin pages: header, stat cards and a table.
export function AdminPageSkeleton({ rows = 8, stats = 4 }: { rows?: number; stats?: number }) {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-slate-200 rounded-lg" />
          <div className="h-3.5 w-72 max-w-full bg-slate-100 rounded-lg" />
        </div>
        <div className="h-9 w-32 bg-slate-200 rounded-lg" />
      </div>

      {stats > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: stats }).map((_, i) => (
            <div key={i} className="rounded-xl border bg-white p-4 space-y-3">
              <div className="h-3 w-20 bg-slate-100 rounded" />
              <div className="h-7 w-24 bg-slate-200 rounded-lg" />
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl border bg-white overflow-hidden">
        <div className="flex gap-3 p-4 border-b">
          <div className="h-9 w-full max-w-xs bg-slate-100 rounded-lg" />
          <div className="h-9 w-24 bg-slate-100 rounded-lg" />
        </div>
        <div className="divide-y">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3.5">
              <div className="h-10 w-10 bg-slate-100 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-1/3 bg-slate-200 rounded" />
                <div className="h-3 w-1/4 bg-slate-100 rounded" />
              </div>
              <div className="h-3.5 w-16 bg-slate-100 rounded hidden sm:block" />
              <div className="h-6 w-16 bg-slate-100 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
