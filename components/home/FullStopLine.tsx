"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { whyStay } from "@/content/home"
import { createFullStopLine } from "./full-stop-engine"
import { fullStopDefaults } from "./full-stop-line"

// DEV ONLY: the "full stop line" group for the shared tuning panel (/?tune=line) + the path editor.
// In a production build this is `null` and the import is dropped, so none of it ships.
const loadTune = process.env.NODE_ENV === "development" ? () => import("./dev/full-stop-line-tune") : null

/**
 * "the full stop finds its home": wraps the hero, the "why stay" band and the signatures section.
 * The period of the hero headline hops twice on load, then becomes a pen on the first scroll: it draws a
 * line down the page and the hand-drawn stay. house at the band's bottom edge, and becomes the door knob.
 * The drawing is one aria-hidden SVG behind all text and the cup (z-1, never catches clicks).
 * The sections mark their parts with data-fsl="hero | band | next | stop | story | heading".
 * Engine: full-stop-engine.ts. Numbers: full-stop-line.ts.
 */
export function FullStopLine({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const el = root.current
    const art = svg.current
    if (!el || !art) return
    const q = (k: string) => el.querySelector<HTMLElement>(`[data-fsl="${k}"]`)
    const hero = q("hero")
    const band = q("band")
    const next = q("next")
    const stop = q("stop")
    if (!hero || !band || !next || !stop) return

    const engine = createFullStopLine(
      { root: el, svg: art, hero, band, next, stop, story: q("story"), heading: q("heading"), word: whyStay.seamWord },
      fullStopDefaults,
    )

    // the period's two hops: once the preloader curtain has lifted (html.preloader-wait gone), or right away
    const html = document.documentElement
    const hop = () => {
      stop.classList.remove("is-hopping")
      void stop.offsetWidth // restart the CSS animation
      stop.classList.add("is-hopping")
    }
    const setHop = (delay: number, ms: number) => {
      stop.style.setProperty("--fsl-hop-delay", `${delay}ms`)
      stop.style.setProperty("--fsl-hop-ms", `${ms}ms`)
    }
    setHop(fullStopDefaults.hopDelay, fullStopDefaults.hopMs)
    let mo: MutationObserver | null = null
    if (!html.classList.contains("preloader-wait")) hop()
    else {
      mo = new MutationObserver(() => {
        if (html.classList.contains("preloader-wait")) return
        mo?.disconnect()
        hop()
      })
      mo.observe(html, { attributes: true, attributeFilter: ["class"] })
    }

    // dev + ?tune: the panel group and the path editor
    let off: (() => void) | undefined
    let gone = false
    if (loadTune && new URLSearchParams(window.location.search).has("tune")) {
      loadTune().then((m) => {
        if (gone) return
        off = m.registerFullStopTuning(engine, {
          setHop,
          replay: () => {
            engine.replay()
            hop()
          },
        })
      })
    }

    return () => {
      gone = true
      off?.()
      mo?.disconnect()
      stop.classList.remove("is-hopping")
      engine.destroy()
    }
  }, [])

  return (
    <div ref={root} className="fsl">
      {children}
      <svg ref={svg} aria-hidden="true" focusable="false" className="fsl-art" />
    </div>
  )
}
