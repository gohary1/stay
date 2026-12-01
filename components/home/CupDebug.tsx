"use client"

import { useEffect, useState, type RefObject } from "react"
import { createPortal } from "react-dom"
import type { App } from "@/components/three/StayCup"
import { stillReason } from "@/components/three/device-gate"

/**
 * ?debug=1 only: a small label in the bottom-left corner showing what the hero cup is doing:
 * "still" (and which device rule kept it there) or "3D", the pixel ratio it draws at right now
 * (after any automatic step-down), and frames per second. Normal visitors never get it: HeroCup only
 * renders this when the address has ?debug=1.
 */
export function CupDebug({ app, mode }: { app: RefObject<App | null>; mode: string }) {
  const [text, setText] = useState("")
  useEffect(() => {
    const tick = () => {
      const a = app.current
      const film = stillReason() ? "film: stills" : "film: 3D"
      if (a) {
        const s = a.stats()
        setText(`3D · ${s.pixelRatio.toFixed(2)}x (max ${s.maxPixelRatio}x) · ${Math.round(s.fps)} fps · ${film}`)
      } else if (mode === "still") setText(`still (${stillReason() ?? "?"}) · ${film}`)
      else setText(`still · 3D loading · ${film}`)
    }
    tick()
    const id = window.setInterval(tick, 500)
    return () => window.clearInterval(id)
  }, [app, mode])

  return createPortal(
    <p
      aria-hidden="true"
      style={{
        position: "fixed", left: 8, bottom: 8, zIndex: 2147483000, margin: 0, padding: "4px 8px", borderRadius: 6,
        background: "rgba(58,25,20,.85)", color: "#FCFCE4", font: "12px/1.3 ui-monospace, monospace", pointerEvents: "none",
      }}
    >
      {text}
    </p>,
    document.body,
  )
}
