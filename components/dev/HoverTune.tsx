"use client"

import { useEffect } from "react"

// DEV ONLY: the hover system's group for the shared tuning panel (/?tune=hover). Dropped from production builds.
const loadTune = process.env.NODE_ENV === "development" ? () => import("./tune/hover-tune") : null

/** Mounted once in app/layout.tsx. Renders nothing; in dev with ?tune it adds the "hover" group to the panel. */
export function HoverTune() {
  useEffect(() => {
    if (!loadTune || !new URLSearchParams(window.location.search).has("tune")) return
    let off: (() => void) | undefined
    let gone = false
    loadTune().then((m) => {
      if (!gone) off = m.registerHoverTuning()
    })
    return () => {
      gone = true
      off?.()
    }
  }, [])
  return null
}
