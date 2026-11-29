/**
 * The "our corner" chapter film: camera shots, giant-word colours and the tuned settings.
 * Ported from the tested prototype (F:\blender\pour\v60-film-reference.html). The shots and
 * v60FilmDefaults are final values — change them only by tuning (?tune=pour, dev only).
 * Used by V60Film.tsx (scroll + text) and components/three/V60FilmScene.tsx (the 3D film).
 */
import { easings, type EasingName } from "@/lib/easing"

type Vec3 = readonly [number, number, number]

/**
 * The five camera shots. pos = where the camera stands, look = what it looks at,
 * fov = zoom (smaller = more zoomed in), pour = pour speed, glow = backlight.
 * They rely on the model's own positions (Cup_Body at the origin), so the model is never re-centred.
 */
export const v60Shots: readonly { name: string; pos: Vec3; look: Vec3; fov: number; pour: number; glow: number }[] = [
  { name: "establish", pos: [-0.03, 0.24, 0.88], look: [-0.05, 0.185, 0], fov: 28, pour: 1.0, glow: 0.55 },
  { name: "grind", pos: [-0.035, 0.205, 0.2], look: [-0.115, 0.135, 0], fov: 30, pour: 0.8, glow: 0.45 },
  { name: "bloom", pos: [0.025, 0.36, 0.07], look: [-0.004, 0.106, 0], fov: 30, pour: 0.7, glow: 0.65 },
  { name: "pour", pos: [0.07, 0.15, 0.24], look: [-0.012, 0.146, 0], fov: 21, pour: 0.35, glow: 0.8 },
  { name: "wait", pos: [-0.02, 0.2, 0.64], look: [-0.05, 0.13, 0], fov: 28, pour: 1.0, glow: 1.0 },
]

/** giant-word colours (drawn on the 3D background canvas only, never as page text) */
export const wordColors = {
  caramel: [214, 160, 112],
  cream: [252, 252, 228],
  cocoa: [140, 86, 58],
  gold: [232, 178, 92],
} as const
export type WordColor = keyof typeof wordColors

/** camera easings offered by the film (from the site's shared presets) */
export const filmEaseNames = ["soft landing", "smooth", "snappy"] as const satisfies readonly EasingName[]
export type FilmEase = (typeof filmEaseNames)[number]

export const wordStyles = ["outline", "filled", "outline + fill"] as const
export const wordCases = ["lowercase", "UPPERCASE", "Capitalised"] as const
export const wordDirs = ["left", "right"] as const

/** phones: up to this width the shorter scroll length and the row progress bar apply */
export const FILM_PHONE_MAX = 700

/** the tuned settings (Gohary's final values from the prototype's `const T`) */
export const v60FilmDefaults = {
  chapterVh: 125, // scroll length per chapter (vh), desktop + tablet
  chapterVhPhone: 90, // scroll length per chapter (vh), phones (≤700px)
  moveShare: 0.55, // part of each chapter spent moving the camera (rest = hold)
  ease: "smooth" as FilmEase,
  wordSlide: 1.3, // how far the giant words travel (1 = one word per chapter)
  wordOpacity: 0.3, // outline strength
  wordSize: 0.44, // letter height, as a share of the screen height
  wordY: 0.43, // vertical position (0 = top, 1 = bottom)
  wordStroke: 4, // outline thickness
  wordGap: 0.43, // space between words
  wordSpacing: 0.005, // letter spacing (em)
  wordFill: 0.2, // solid fill strength (used by 'filled' and 'outline + fill')
  wordBlur: 0, // softness (px), makes them feel further away
  wordWeight: 800,
  wordStyle: "filled" as (typeof wordStyles)[number],
  wordColor: "caramel" as WordColor,
  wordCase: "lowercase" as (typeof wordCases)[number],
  wordDir: "left" as (typeof wordDirs)[number],
  glow: 1,
  slowmo: 0.35, // pour speed in the pour chapter
  drift: 0.06, // slow push-in while a shot holds
  lean: 1, // mouse lean strength
}
export type V60FilmTuning = typeof v60FilmDefaults

/** the scroll length as CSS variables on the film wrapper (read by globals.css, so the height is right from the first paint) */
export const filmLengthVars = (t: V60FilmTuning) =>
  ({ "--film-chapter": `${t.chapterVh}vh`, "--film-chapter-phone": `${t.chapterVhPhone}vh` }) as Record<string, string>

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** "cubic-bezier(a, b, c, d)" → [a, b, c, d] */
const curves = new Map<string, [number, number, number, number]>()
export function curveOf(name: EasingName): [number, number, number, number] {
  let c = curves.get(name)
  if (!c) {
    const n = easings[name].match(/-?[\d.]+/g)!.map(Number)
    c = [n[0], n[1], n[2], n[3]]
    curves.set(name, c)
  }
  return c
}

/** cubic-bezier easing, solved for x (same as CSS) */
export function bezier(x: number, [x1, y1, x2, y2]: readonly number[]) {
  let t = x
  for (let i = 0; i < 6; i++) {
    const cx = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3 - x
    const dx = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t
    if (Math.abs(dx) < 1e-6) break
    t = clamp01(t - cx / dx)
  }
  return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3
}
