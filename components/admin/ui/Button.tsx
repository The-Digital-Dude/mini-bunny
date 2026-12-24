import React from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

const variants = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  secondary: "border border-border bg-card text-foreground hover:bg-muted",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
  danger: "bg-danger text-white hover:bg-danger/90",
  "danger-soft": "border border-danger-line bg-danger-soft text-danger hover:bg-danger-line/40",
  success: "bg-success text-white hover:bg-success/90",
}
const sizes = {
  sm: "h-9 px-3 text-xs pointer-coarse:h-10",
  md: "h-10 px-4 text-sm",
  icon: "h-10 w-10",
}

export function buttonClass(variant: keyof typeof variants = "primary", size: keyof typeof sizes = "md", className?: string) {
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    className
  )
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  /** shows a spinner and disables the button */
  loading?: boolean
  /** renders a link that looks like a button */
  href?: string
}

export function Button({ variant, size, loading, href, className, children, disabled, type = "button", ...props }: ButtonProps) {
  const classes = buttonClass(variant, size, className)
  if (href) {
    return (
      <Link href={href} prefetch={false} className={classes} aria-label={props["aria-label"]} title={props.title}>
        {children}
      </Link>
    )
  }
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}
