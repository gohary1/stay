"use client"

import dynamic from "next/dynamic"
import { useCallback, useState } from "react"
import { cn } from "@/lib/utils"
import { ourCorner } from "@/content/home"

// three.js only runs in the browser — load it after the page
const PourScene = dynamic(() => import("@/components/three/PourScene"), { ssr: false })

/** The looping 3D pour in the middle "Our corner" blob, with a handwritten caption and a sticker. */
export function CornerPour({ className }: { className?: string }) {
  const { pour } = ourCorner
  const [ready, setReady] = useState(false)
  const handleReady = useCallback(() => setReady(true), [])

  return (
    <div className="relative">
      <div role="img" aria-label={pour.alt} className={cn("relative overflow-hidden bg-oat", className)}>
        <PourScene src={pour.src} onReady={handleReady} />

        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center justify-center font-hand text-[22px] font-bold text-roast/70 transition-opacity duration-500",
            ready ? "opacity-0" : "opacity-100",
          )}
        >
          {pour.loading}
        </span>

        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-[6%] px-4 text-center font-hand text-[22px] font-bold leading-tight text-roast/80"
        >
          {pour.caption}
        </span>
      </div>

      <p
        aria-hidden
        className="absolute -right-2 -top-3 max-w-[12ch] rotate-6 rounded-[28px_36px_30px_40px] bg-roast px-4 py-2.5 font-hand text-[20px] font-bold leading-[1.05] text-cream sm:-right-4"
      >
        {pour.sticker}
      </p>
    </div>
  )
}
