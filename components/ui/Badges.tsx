import { cn } from "@/lib/utils"
import { site } from "@/content/site"
import type { MenuFlag } from "@/content/menu"

/** Roast pill, cream handwriting. */
export function SignatureBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-roast px-3 pb-0.5 pt-1 font-hand text-[18px] font-bold leading-none text-cream",
        className,
      )}
    >
      {site.ui.signature}
    </span>
  )
}

/** Caramel pill, espresso handwriting. */
export function CubesTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-caramel px-3 pb-0.5 pt-1 font-hand text-[18px] font-bold leading-none text-espresso",
        className,
      )}
    >
      {site.ui.cubesBlended}
    </span>
  )
}

export function FlagBadges({ flags, className }: { flags?: MenuFlag[]; className?: string }) {
  if (!flags?.length) return null
  return (
    <span className={cn("inline-flex flex-wrap gap-1.5", className)}>
      {flags.map((flag) => (flag === "signature" ? <SignatureBadge key={flag} /> : <CubesTag key={flag} />))}
    </span>
  )
}
