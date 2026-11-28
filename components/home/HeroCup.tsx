"use client"

import dynamic from "next/dynamic"
import { cn } from "@/lib/utils"
import { hero } from "@/content/home"

// three.js only runs in the browser — load it after the page, so the hero text shows instantly
const StayCup = dynamic(() => import("@/components/three/StayCup"), { ssr: false })

/**
 * The 3D stay. cup in the hero blob. All behaviour (drag to tip, sloshing coffee, topper spin on hover,
 * lighting) lives in components/three/stay-cup-scene.js — don't add controls or lights around it.
 * The canvas uses touch-action: none, so the blob is kept smaller on phones to leave room to scroll past.
 */
export function HeroCup({ className }: { className?: string }) {
  const { model } = hero

  return (
    <div
      role="img"
      aria-label={model.alt}
      data-anim="hero-cup"
      className={cn("relative select-none overflow-hidden bg-oat", className)}
    >
      <StayCup src={model.src} background={null} coffeeBrightness={1.25} exposure={1.15} />

      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-[5%] text-center font-hand text-[20px] font-bold text-roast/75"
      >
        {model.hint}
      </span>
    </div>
  )
}
