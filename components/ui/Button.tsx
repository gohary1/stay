import Link from "next/link"
import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"

type Variant = "primary" | "secondary" | "on-dark"

const base =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full px-7 text-[16px] font-bold leading-none transition-colors duration-200"

const variants: Record<Variant, string> = {
  primary: "bg-roast text-cream hover:bg-cherry",
  secondary: "border-[1.5px] border-roast text-roast hover:bg-roast hover:text-cream",
  /** cream outline, for roast bands */
  "on-dark": "border-[1.5px] border-cream text-cream hover:bg-cream hover:text-roast",
}

type CommonProps = {
  variant?: Variant
  className?: string
  children: ReactNode
}

type LinkButtonProps = CommonProps & {
  href: string
  /** opens in a new tab (Instagram, Maps) */
  external?: boolean
}

type NativeButtonProps = CommonProps & Omit<ComponentProps<"button">, "className" | "children"> & { href?: undefined }

export function Button(props: LinkButtonProps | NativeButtonProps) {
  const { variant = "primary", className, children } = props
  const classes = cn(base, variants[variant], className)

  if (props.href !== undefined) {
    const { href, external } = props
    if (external) {
      return (
        <a href={href} className={classes} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      )
    }
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    )
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { variant: _v, className: _c, children: _ch, ...rest } = props
  return (
    <button type="button" {...rest} className={classes}>
      {children}
    </button>
  )
}
