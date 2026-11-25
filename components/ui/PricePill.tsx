import { cn } from "@/lib/utils"
import { site } from "@/content/site"
import { basePrice, isSized, type MenuPrice } from "@/content/menu"

/** Oat pill: "170 LE" — or "from 130 LE" for drinks with sizes. */
export function PricePill({ price, className }: { price: MenuPrice; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-baseline gap-1 whitespace-nowrap rounded-full bg-oat px-3 pb-0.5 pt-1 font-hand font-bold leading-none text-roast",
        className,
      )}
    >
      {isSized(price) && <span className="text-[16px]">{site.ui.from}</span>}
      <span className="text-[22px]">{basePrice(price)}</span>
      <span className="text-[14px]">{site.ui.currency}</span>
    </span>
  )
}

/** "Regular 130 · Large 155" */
export function SizesLine({ price, className }: { price: MenuPrice; className?: string }) {
  if (!isSized(price)) return null
  return (
    <p className={cn("font-hand text-[19px] font-bold leading-tight text-roast", className)}>
      {site.ui.regular} {price.regular} · {site.ui.large} {price.large}
    </p>
  )
}
