import Link from "next/link"

export function listLimit(raw: string | undefined, base: number) {
  return Math.min(Math.max(Number(raw) || base, base), 10000)
}

export default function LoadOlder({ shown, limit, step }: { shown: number; limit: number; step: number }) {
  if (shown < limit) return null
  return (
    <div className="text-center">
      <Link href={`?limit=${limit + step}`} scroll={false} className="inline-block rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted">
        Showing the latest {shown}. Load older records
      </Link>
    </div>
  )
}
