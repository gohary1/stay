import { cn } from "@/lib/utils"
import { site } from "@/content/site"

type LogoProps = {
  className?: string
  /**
   * "mark" — the real logo artwork (public/images/brand/logo-mark.png), drawn as a
   *          mask so it takes the current text colour (roast on cream, cream on dark).
   * "text" — plain-text fallback in DM Sans (the logo is never typeset in the display face).
   * To swap in an SVG later: replace logo-mark.png (or the logo-mask utility in globals.css).
   */
  variant?: "mark" | "text"
}

export function Logo({ className, variant = "mark" }: LogoProps) {
  if (variant === "text") {
    return <span className={cn("font-sans font-bold leading-none tracking-tight", className)}>{site.name}</span>
  }
  return (
    <span
      role="img"
      aria-label={site.name}
      className={cn("logo-mask inline-block aspect-[841/312] h-9", className)}
    />
  )
}
