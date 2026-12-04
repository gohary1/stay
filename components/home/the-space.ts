/**
 * Settings for "the space" photo drift (components/home/TheSpace.tsx).
 * Dev: tune these live with ?tune=space, then "copy values" and paste them here.
 */
import { easings, type EasingName } from "@/lib/easing"

export type SpaceEasing = EasingName | "linear"
export const spaceEasingNames: readonly SpaceEasing[] = ["linear", ...(Object.keys(easings) as EasingName[])]

export const spaceDefaults = {
  /** how far you scroll while the row is pinned, in vh (from 768px wide) */
  length: 200,
  /** the same on phones and small tablets (under 768px), in vh */
  lengthPhone: 160,
  /** space between the photos, px */
  gap: 22,
  /** makes every photo taller or shorter (1 = as set in content/home.ts) */
  heightScale: 1,
  /** how the row speeds up and slows down over the scroll */
  easing: "smooth" as SpaceEasing,
  /** touch screens: how closely the row follows the scroll (higher = tighter, 0 = no smoothing). Phones scroll
   *  natively and the row is moved a frame behind, which looked jittery; a little glide hides that */
  followPhone: 12,
}
export type SpaceTuning = typeof spaceDefaults

/** the values the CSS reads (set on the section) */
export function spaceCssVars(t: SpaceTuning): Record<string, string> {
  return {
    "--space-length": `${t.length}vh`,
    "--space-length-phone": `${t.lengthPhone}vh`,
    "--space-gap": `${t.gap}px`,
    "--space-scale": String(t.heightScale),
  }
}

/**
 * The site's easing presets (CSS cubic-bezier curves, lib/easing.ts) as functions of 0…1.
 * The result is kept within 0…1, so "bouncy" can't push the row past its end.
 */
export function spaceEase(name: SpaceEasing): (t: number) => number {
  if (name === "linear") return (t) => t
  const [x1, y1, x2, y2] = easings[name].match(/-?[\d.]+/g)!.map(Number)
  const bez = (t: number, a: number, b: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  return (x) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    // find the curve's t for this x (x always grows with t for these presets), then read y there
    let lo = 0
    let hi = 1
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (bez(mid, x1, x2) < x) lo = mid
      else hi = mid
    }
    return Math.min(1, Math.max(0, bez((lo + hi) / 2, y1, y2)))
  }
}
