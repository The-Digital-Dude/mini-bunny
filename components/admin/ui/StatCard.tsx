import React from "react"
import Link from "next/link"
import { LucideIcon, ArrowUpRight, TrendingUp, TrendingDown } from "lucide-react"
import { cn } from "@/lib/utils"

export interface StatCardProps {
  title: string
  value: string | number
  sub?: string
  trend?: {
    value: number | string
    positive?: boolean
    label?: string
  }
  icon: LucideIcon
  color?: keyof typeof toneOf
  href?: string
  className?: string
}

const toneClass = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-info-soft text-info",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
}

// older colour names used by existing pages
const toneOf = {
  amber: "warning", sky: "info", indigo: "info", violet: "info", emerald: "success", rose: "danger", slate: "neutral",
  neutral: "neutral", info: "info", success: "success", warning: "warning", danger: "danger",
} as const

export function StatCard({
  title,
  value,
  sub,
  trend,
  icon: Icon,
  color = "info",
  href,
  className,
}: StatCardProps) {
  const tone = toneClass[toneOf[color] ?? "info"]

  const innerContent = (
    <>
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-sm font-medium text-muted-foreground">
            {title}
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-heading text-2xl font-bold tracking-tight text-foreground lg:text-3xl">
              {value}
            </span>
            {trend && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 text-xs font-semibold rounded-full px-2 py-0.5 border",
                  trend.positive !== false
                    ? "bg-success-soft text-success border-success-line"
                    : "bg-danger-soft text-danger border-danger-line"
                )}
              >
                {trend.positive !== false ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {trend.value}
              </span>
            )}
          </div>
          {sub && (
            <span className="mt-1 text-xs font-medium text-muted-foreground line-clamp-1">
              {sub}
            </span>
          )}
        </div>

        <div className="flex flex-col items-end gap-2">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              tone
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
          {href && (
            <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:text-foreground group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          )}
        </div>
      </div>
    </>
  )

  const cardClasses = cn(
    "group relative overflow-hidden rounded-2xl bg-card p-4 sm:p-5 border border-border shadow-bunny-soft",
    href && "cursor-pointer transition-colors hover:border-bunny-blue-300",
    className
  )

  if (href) {
    return (
      <Link href={href} className={cardClasses}>
        {innerContent}
      </Link>
    )
  }

  return <div className={cardClasses}>{innerContent}</div>
}
