"use client"

import { useEffect } from "react"

// DEV ONLY: the preloader's group for the shared tuning panel (/?tune, see components/dev/DevTune.tsx).
// In a production build this is `null` and the import is dropped, so none of it ships.
const loadPreloaderTune = process.env.NODE_ENV === "development" ? () => import("./dev/preloader-tune") : null

/** Rendered by Preloader.tsx. Renders nothing; in dev with ?tune it adds the "preloader" group. */
export function PreloaderDevTune() {
  useEffect(() => {
    if (!loadPreloaderTune || !new URLSearchParams(window.location.search).has("tune")) return
    let off: (() => void) | undefined
    let gone = false
    loadPreloaderTune().then((m) => {
      if (!gone) off = m.registerPreloaderTuning()
    })
    return () => {
      gone = true
      off?.()
    }
  }, [])
  return null
}
