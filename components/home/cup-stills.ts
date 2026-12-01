import type { HeroTuning } from "./hero-tuning"

/**
 * The hero cup's still images (scripts/render-cup-still.mjs renders them, HeroCup.tsx shows them, Hero.tsx
 * preloads the right one). One list, so the three always agree.
 *
 * Each still is the live cup's first frame rendered at an exact pixel size, the same way the live cup draws
 * it (same renderer, same anti-aliasing), so a screen gets a picture as sharp as the live cup will be there
 * and the fade from still to live doesn't show. Widths go up in ~8% steps (desktop ~15%), so the browser's
 * pick is never more than one small step bigger than what the live cup draws.
 *
 * The live cup's drawing area is a square 1.45 x the cup box's width (app/globals.css .hero-cup__canvas),
 * and draws at the screen's pixel ratio up to 3 (stay-cup-scene.js maxPixelRatio). `sizes` below is that
 * square's width in CSS pixels, worked out from the same numbers as the CSS (hero-tuning.ts + globals.css).
 */

const CANVAS = 1.45 // drawing area width / cup box width (.hero-cup__canvas inset: 0 -22.5%)
const PHONE_BOX_VW = 54 // .hero-cup width on phones when hero-tuning's cupWidth is null (globals.css)
const TABLET_BOX_VW = 26 // same, tablets

const r = (v: number) => Math.round(v * 10000) / 10000
/** even pixel widths from `from` to `to`, each ~`step` bigger than the last */
const ladder = (from: number, to: number, step: number) => {
  const out: number[] = []
  for (let w = from; w < to; w *= step) out.push(Math.round(w / 2) * 2)
  if (to / out[out.length - 1] < 1.03) out.pop() // the last step would be almost the same as `to`
  out.push(to)
  return out
}

export type CupStillSet = {
  look: "phone" | "laptop" | "big"
  /** media query of the <picture> <source> (null = the <img> fallback) */
  media: string | null
  sizes: string
  widths: number[]
}

/** pass heroTuningDefaults (a type-only import here, so plain Node can load this file for the render script) */
export function cupStillSets(t: HeroTuning): CupStillSet[] {
  const L = t.laptop
  const B = t.bigScreen
  const phoneVw = r((t.phone.cupWidth ?? PHONE_BOX_VW) * CANVAS)
  const tabletVw = r((t.tablet.cupWidth ?? TABLET_BOX_VW) * CANVAS)
  // desktop: like heroTuningCss — fixed share below laptop width, straight line laptop → big screen, fixed above
  const a = Math.max(1024, L.screenWidth)
  const b = B.screenWidth
  const lapVw = r((L.cupWidth! / L.screenWidth) * 100 * CANVAS)
  const bigVw = r((B.cupWidth! / B.screenWidth) * 100 * CANVAS)
  const line = `calc((${L.cupWidth}px + ${B.cupWidth! - L.cupWidth!} * (100vw - ${a}px) / ${b - a}) * ${CANVAS})`
  const blend = b - a >= 50
  const desktop = blend ? `(min-width: ${b}px) ${bigVw}vw, (min-width: ${a}px) ${line}, ${lapVw}vw` : `${lapVw}vw`
  return [
    { look: "big", media: "(min-width: 2000px)", sizes: desktop, widths: ladder(600, 1600, 1.15) },
    { look: "laptop", media: "(min-width: 1024px)", sizes: desktop, widths: ladder(320, 1200, 1.15) },
    { look: "phone", media: null, sizes: `(min-width: 768px) ${tabletVw}vw, ${phoneVw}vw`, widths: ladder(280, 1080, 1.08) },
  ]
}

export const cupStillUrl = (look: string, w: number) => `/images/hero/cup-still-${look}-${w}.webp`
export const cupStillSrcSet = (s: CupStillSet) => s.widths.map((w) => `${cupStillUrl(s.look, w)} ${w}w`).join(", ")
