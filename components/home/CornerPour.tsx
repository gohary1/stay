"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useRef, useState, type RefObject } from "react"
import { cn } from "@/lib/utils"
import { ourCorner } from "@/content/home"

// three.js only runs in the browser — load it after the page
const PourScene = dynamic(() => import("@/components/three/PourScene"), { ssr: false })

/**
 * Warm glow drawn inside the 3D scene (so the glass refracts it).
 * The edge is exactly roast (--color-roast), the stage colour, so the canvas edges blend in.
 */
const GLOW = { inner: "#C9925A", mid: "#7A4A2A", edge: "#3A1914" }

/**
 * The looping 3D pour, centre stage in "our corner", with the "worth the wait." sticker.
 * The box (.corner-model) has its final size from the first paint, so nothing shifts when the model loads.
 */
export function CornerPour({ push, className }: { push?: RefObject<number>; className?: string }) {
  const { pour } = ourCorner
  const [ready, setReady] = useState(false)
  const handleReady = useCallback(() => setReady(true), [])

  // only start the 3D pour when it's about a screen away: it sits far below the hero, so it
  // shouldn't compete with the hero cup (and the preloader) for the network and the graphics card
  const boxRef = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setNear(true)
        io.disconnect()
      },
      { rootMargin: "100% 0px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={boxRef} className={cn("corner-model", className)}>
      <div role="img" aria-label={pour.alt} className="absolute inset-0 bg-roast">
        {near && <PourScene src={pour.src} onReady={handleReady} glow={GLOW} push={push} />}
      </div>

      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 flex items-center justify-center font-hand text-[22px] font-bold text-cream/70 transition-opacity duration-500",
          ready ? "opacity-0" : "opacity-100",
        )}
      >
        {pour.loading}
      </span>

      <p aria-hidden="true" className="corner-sticker">
        {pour.sticker}
      </p>
    </div>
  )
}
