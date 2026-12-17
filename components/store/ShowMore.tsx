"use client"

import { Children, useState, type ReactNode } from "react"

/**
 * Reveals server-rendered children in batches. Keeps ISR pages static (no searchParams)
 * while avoiding rendering hundreds of cards at once.
 */
export default function ShowMore({
  children,
  step = 12,
  className,
}: {
  children: ReactNode
  step?: number
  className?: string
}) {
  const items = Children.toArray(children)
  const [count, setCount] = useState(step)
  const remaining = items.length - count

  return (
    <>
      <div className={className}>{items.slice(0, count)}</div>
      {remaining > 0 && (
        <div className="flex justify-center mt-8">
          <button
            type="button"
            onClick={() => setCount((c) => c + step)}
            className="px-6 py-2.5 rounded-full border border-bunny-border bg-white text-sm font-semibold text-bunny-text hover:bg-bunny-muted/40 transition-colors"
          >
            Show more ({remaining} more)
          </button>
        </div>
      )}
    </>
  )
}
