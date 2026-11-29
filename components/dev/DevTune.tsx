"use client"

import dynamic from "next/dynamic"
import { useSyncExternalStore } from "react"

// DEV ONLY: the shared tuning panel (components/dev/tune). In a production build `Panel` is null
// and the import is dropped, so none of the panel's code ships; this component then renders nothing.
const Panel =
  process.env.NODE_ENV === "development" ? dynamic(() => import("./tune/TunePanel"), { ssr: false }) : null

const noSubscribe = () => () => {}
const hasTune = () => new URLSearchParams(window.location.search).has("tune")

/** Mounted once in app/layout.tsx. Shows the tuning panel on any page opened with ?tune (dev only). */
export function DevTune() {
  const on = useSyncExternalStore(noSubscribe, () => !!Panel && hasTune(), () => false)
  return Panel && on ? <Panel /> : null
}
