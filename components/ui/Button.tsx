import Link from "next/link"
import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"

type Variant = "primary" | "secondary" | "on-dark"

// "btn" = the coffee-fill hover + press squash (hover system in app/globals.css)
const base = "btn inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border-[1.5px] px-7 text-[16px] font-bold leading-none"

const variants: Record<Variant, string> = {
  primary: "btn--roast border-roast bg-roast text-cream",
  secondary: "btn--outline border-roast text-roast",
  /** cream outline, for roast bands */
  "on-dark": "btn--outline-cream border-cream text-cream",
}

type CommonProps = {
  variant?: Variant
  className?: string
  children: ReactNode
  /** leans toward the mouse (desktop only, components/layout/Magnetic.tsx) */
  magnetic?: boolean
}

type LinkButtonProps = CommonProps & {
  href: string
  /** opens in a new tab (Instagram, Maps) */
  external?: boolean
}

type NativeButtonProps = CommonProps & Omit<ComponentProps<"button">, "className" | "children"> & { href?: undefined }

export function Button(props: LinkButtonProps | NativeButtonProps) {
  const { variant = "primary", className, children, magnetic } = props
  const classes = cn(base, variants[variant], className)
  const mag = magnetic ? { "data-magnetic": "" } : {}

  if (props.href !== undefined) {
    const { href, external } = props
    if (external) {
      return (
        <a href={href} className={classes} target="_blank" rel="noopener noreferrer" {...mag}>
          {children}
        </a>
      )
    }
    return (
      <Link href={href} className={classes} {...mag}>
        {children}
      </Link>
    )
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { variant: _v, className: _c, children: _ch, magnetic: _m, ...rest } = props
  return (
    <button type="button" {...rest} className={classes} {...mag}>
      {children}
    </button>
  )
}
