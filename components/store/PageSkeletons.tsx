// Reusable storefront loading skeletons (server components, no client JS).
const bar = "bg-bunny-muted/60 rounded-full"

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bunny-bg animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="container mx-auto py-8 space-y-8">{children}</div>
    </div>
  )
}

function Heading({ sub = true }: { sub?: boolean }) {
  return (
    <div className="space-y-2">
      <div className={`h-8 w-56 ${bar}`} />
      {sub && <div className="h-4 w-80 max-w-full bg-bunny-muted/40 rounded-full" />}
    </div>
  )
}

export function GridPageSkeleton({ items = 8 }: { items?: number }) {
  return (
    <Shell>
      <Heading />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {Array.from({ length: items }).map((_, i) => (
          <div key={i} className="bg-white/60 p-3 rounded-2xl border border-bunny-border/40 space-y-3">
            <div className="aspect-[3/4] w-full bg-bunny-muted/60 rounded-xl" />
            <div className="space-y-1.5 pt-1">
              <div className={`h-4 w-5/6 ${bar}`} />
              <div className="h-4 w-2/5 bg-bunny-muted/50 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </Shell>
  )
}

export function CardListSkeleton({ items = 6 }: { items?: number }) {
  return (
    <Shell>
      <Heading />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: items }).map((_, i) => (
          <div key={i} className="bg-white/60 rounded-2xl border border-bunny-border/40 overflow-hidden">
            <div className="aspect-[16/10] bg-bunny-muted/60" />
            <div className="p-4 space-y-2">
              <div className={`h-5 w-3/4 ${bar}`} />
              <div className="h-3 w-full bg-bunny-muted/40 rounded-full" />
              <div className="h-3 w-2/3 bg-bunny-muted/40 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </Shell>
  )
}

export function ArticleSkeleton() {
  return (
    <Shell>
      <div className="max-w-3xl mx-auto space-y-6">
        <Heading />
        <div className="aspect-[16/7] bg-bunny-muted/50 rounded-2xl" />
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className={`h-3.5 bg-bunny-muted/40 rounded-full ${i % 3 === 2 ? "w-2/3" : "w-full"}`} />
        ))}
      </div>
    </Shell>
  )
}

export function TwoColumnSkeleton() {
  return (
    <Shell>
      <Heading sub={false} />
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex gap-4 bg-white/60 p-4 rounded-2xl border border-bunny-border/40">
              <div className="w-24 h-24 bg-bunny-muted/60 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2 pt-1">
                <div className={`h-4 w-2/3 ${bar}`} />
                <div className="h-4 w-1/4 bg-bunny-muted/50 rounded-full" />
                <div className="h-8 w-28 bg-bunny-muted/40 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
        <div className="bg-white/60 p-5 rounded-2xl border border-bunny-border/40 space-y-4 h-fit">
          <div className={`h-5 w-1/2 ${bar}`} />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex justify-between">
              <div className="h-3.5 w-1/3 bg-bunny-muted/40 rounded-full" />
              <div className="h-3.5 w-1/5 bg-bunny-muted/40 rounded-full" />
            </div>
          ))}
          <div className="h-11 w-full bg-bunny-muted/60 rounded-xl" />
        </div>
      </div>
    </Shell>
  )
}

export function FormSkeleton() {
  return (
    <Shell>
      <div className="max-w-md mx-auto bg-white/60 p-6 rounded-2xl border border-bunny-border/40 space-y-4">
        <div className={`h-7 w-40 ${bar} mx-auto`} />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <div className="h-3 w-24 bg-bunny-muted/40 rounded-full" />
            <div className="h-11 w-full bg-bunny-muted/50 rounded-xl" />
          </div>
        ))}
        <div className="h-11 w-full bg-bunny-muted/70 rounded-xl" />
      </div>
    </Shell>
  )
}
