import { cn } from "@/lib/utils"
import type { MenuItem } from "@/content/menu"
import { FlagBadges } from "./Badges"
import { PricePill, SizesLine } from "./PricePill"

/**
 * Caveat name — dotted leader — price pill.
 * Sizes line, badges and description sit underneath.
 * `pillClassName` lets the pill switch colour when the row sits on an oat background.
 */
export function MenuRow({
  item,
  className,
  pillClassName,
}: {
  item: MenuItem
  className?: string
  pillClassName?: string
}) {
  const hasMeta = typeof item.price === "object" || !!item.flags?.length || !!item.note
  return (
    <div className={cn("py-3", className)} data-anim="menu-row">
      <div className="flex items-end gap-3">
        <h3 className="min-w-0 font-hand text-[26px] font-bold leading-[1.05] text-espresso">{item.name}</h3>
        <span aria-hidden className="mb-[7px] min-w-6 flex-1 border-b-2 border-dotted border-roast/35" />
        <PricePill price={item.price} className={pillClassName} />
      </div>

      {hasMeta && (
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <SizesLine price={item.price} />
          {item.note && <p className="text-[14px] leading-snug text-espresso/80">{item.note}</p>}
          <FlagBadges flags={item.flags} />
        </div>
      )}

      {item.description && <p className="mt-1.5 max-w-[46ch] text-[14px] leading-[1.5] text-espresso/85">{item.description}</p>}
    </div>
  )
}
