"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { whyStay } from "@/content/home"
import { createHouseDrawing } from "./house-drawing-engine"
import { houseDefaults } from "./house-drawing"

/**
 * The hand-drawn stay. house: wraps the "why stay" band and the signatures section.
 * The house sits on the seam between them and draws itself as you scroll (un-draws scrolling back up);
 * the window and door glows fade in when it's finished. Also runs the giant seam word and the two text
 * reveals. The drawing is one aria-hidden SVG behind all text (z-1, never catches clicks).
 * The sections mark their parts with data-house="band | next | story | heading".
 * Engine: house-drawing-engine.ts. Numbers: house-drawing.ts.
 */
export function HouseDrawing({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const el = root.current
    const art = svg.current
    if (!el || !art) return
    const q = (k: string) => el.querySelector<HTMLElement>(`[data-house="${k}"]`)
    const band = q("band")
    // the signatures section ([data-house="next"]) gets its top room from CSS (.house-next)
    if (!band) return

    const engine = createHouseDrawing(
      { root: el, svg: art, band, story: q("story"), heading: q("heading"), word: whyStay.seamWord },
      houseDefaults,
    )

    return () => {
      engine.destroy()
    }
  }, [])

  return (
    <div ref={root} className="house-wrap">
      {children}
      <svg ref={svg} aria-hidden="true" focusable="false" className="house-art" />
    </div>
  )
}
