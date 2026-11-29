import { easings, type EasingName } from "@/lib/easing"

/**
 * The hero cup's entrance, all numbers in one place, per screen size (used by HeroCup.tsx).
 * Production reads these as they are; in development /?tune=entrance shows sliders for the set of the
 * screen you're on, and its "copy values" gives JSON with exactly this shape, ready to paste back here.
 *
 * Only the box around the 3D drawing area (.hero-cup__canvas) moves: transform + opacity.
 * startOffset / peakScale null = "auto", the original flight: the cup appears at the bottom middle of
 * the visible hero, grows past full size while still low ("peak"), then glides up into place.
 */
export type EntranceEasing = "original flight" | EasingName

export type CupEntrance = {
  /** how far below its final spot it starts, in vh. null = auto: the bottom of the visible hero */
  startOffset: number | null
  startScale: number
  /** how big it grows while still low, before gliding up. null = auto (1.15–1.5, fits the screen), 1 = no peak */
  peakScale: number | null
  /** degrees; turns back to 0 as it lands */
  startRotation: number
  startOpacity: number
  /** seconds */
  duration: number
  /** seconds, counted from when the preloader lifts (or page load without it) */
  delay: number
  /** "original flight" = the four original curves; otherwise one of the site presets (lib/easing.ts) */
  easing: EntranceEasing
  /** % past full size before settling (0 = none) */
  overshoot: number
  /** % squash-and-stretch right after landing (0 = off) */
  squash: number
  /** seconds for the fade-in (can finish before the movement) */
  fadeDuration: number
  /** nobody can grab the cup mid-flight */
  lockDrag: boolean
}

export type DesktopEntrance = CupEntrance & {
  /** the browser width (px) these values were tuned at */
  screenWidth: number
}
/** one set per screen size; desktop blends between laptop and bigScreen by browser width */
export type CupEntranceTuning = { phone: CupEntrance; tablet: CupEntrance; laptop: DesktopEntrance; bigScreen: DesktopEntrance }
export type EntranceBand = keyof CupEntranceTuning

// what all screens share (tuned 2026-11-29)
const shared = {
  startRotation: 12,
  startOpacity: 1,
  duration: 1.9,
  delay: 0,
  easing: "smooth",
  overshoot: 0,
  squash: 1,
  fadeDuration: 1,
  lockDrag: true,
} as const

export const cupEntranceDefaults: CupEntranceTuning = {
  phone: { startOffset: 36, startScale: 0.85, peakScale: 1.6, ...shared },
  // not tuned separately: same as laptop
  tablet: { startOffset: 35, startScale: 1, peakScale: 1.6, ...shared },
  laptop: { screenWidth: 1550, startOffset: 35, startScale: 1, peakScale: 1.6, ...shared },
  bigScreen: { screenWidth: 2000, startOffset: 44, startScale: 1, peakScale: 1.5, ...shared },
}

/** which set applies at this browser width (desktop: the nearer of laptop / bigScreen) */
export function entranceBandAt(t: CupEntranceTuning, width: number): EntranceBand {
  if (width < 768) return "phone"
  if (width < 1024) return "tablet"
  return width < (t.laptop.screenWidth + t.bigScreen.screenWidth) / 2 ? "laptop" : "bigScreen"
}

/**
 * The entrance for this browser width. Phone / tablet: their own set. Desktop: numbers move in a
 * straight line from the laptop set (at its width) to the bigScreen set (at its width), and stay put
 * outside that range; easing and on/off settings come from the nearer set.
 */
export function cupEntranceAt(t: CupEntranceTuning, width: number): CupEntrance {
  const band = entranceBandAt(t, width)
  if (band === "phone" || band === "tablet") return t[band]
  const L = t.laptop
  const B = t.bigScreen
  const span = B.screenWidth - L.screenWidth
  const f = span < 50 ? 0 : Math.min(1, Math.max(0, (width - L.screenWidth) / span))
  const near = f < 0.5 ? L : B
  const mix = (x: number | null, y: number | null) => (x == null || y == null ? (f < 0.5 ? x : y) : Math.round((x + (y - x) * f) * 1000) / 1000)
  return {
    ...near,
    startOffset: mix(L.startOffset, B.startOffset),
    startScale: mix(L.startScale, B.startScale) as number,
    peakScale: mix(L.peakScale, B.peakScale),
    startRotation: mix(L.startRotation, B.startRotation) as number,
    startOpacity: mix(L.startOpacity, B.startOpacity) as number,
    duration: mix(L.duration, B.duration) as number,
    delay: mix(L.delay, B.delay) as number,
    overshoot: mix(L.overshoot, B.overshoot) as number,
    squash: mix(L.squash, B.squash) as number,
    fadeDuration: mix(L.fadeDuration, B.fadeDuration) as number,
  }
}

// the original flight's curves, one per step: appear → grow → hold → glide up
const ORIGINAL = ["ease-out", "cubic-bezier(0.22, 1, 0.36, 1)", "ease-in-out", "cubic-bezier(0.55, 0, 0.2, 1)"]
const SQUASH_MS = 320

/** the auto peak size for a drawing area this tall: as big as fits ~80% of the screen height, 1.15–1.5 */
export const autoPeakScale = (boxHeight: number) => Math.min(1.5, Math.max(1.15, (window.innerHeight * 0.8) / boxHeight))

/** the auto start position, in vh below the final spot (for showing on the "auto" slider) */
export function autoStartOffset(el: HTMLElement, startScale: number): number {
  const r = el.getBoundingClientRect()
  const heroBox = el.closest(".hero")?.getBoundingClientRect()
  const bottom = Math.min(window.innerHeight, heroBox?.bottom ?? window.innerHeight)
  const y = bottom - r.height * startScale * 0.42 - (r.top + r.height / 2)
  return Math.round((y / window.innerHeight) * 100)
}

/**
 * Plays the entrance on `el` (which must be at rest: no running animations).
 * Returns the started animations, or null when the hero is off screen (then the cup is just there).
 * `rate` 0.25 = slow motion (dev panel).
 */
export function playCupEntrance(el: HTMLElement, t: CupEntrance, rate = 1): Animation[] | null {
  // where the cup rests now, and where the flight starts
  const r = el.getBoundingClientRect()
  const vh = window.innerHeight
  const heroBox = el.closest(".hero")?.getBoundingClientRect()
  const bottom = Math.min(vh, heroBox?.bottom ?? vh)
  const auto = t.startOffset == null
  // hero scrolled away (reload halfway down the page): no flight, just be there
  if (r.bottom < 0 || r.top > vh || (auto && bottom < r.height * 0.5)) return null

  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  const h = r.height
  // auto: the cup sits in the top ~3/4 of its drawing area, so let the empty bottom hang just below the edge
  const at = (scale: number) =>
    auto ? `${window.innerWidth / 2 - cx}px, ${bottom - h * scale * 0.42 - cy}px` : `0px, ${((t.startOffset ?? 0) / 100) * vh}px`

  const s0 = t.startScale
  const peak = t.peakScale ?? autoPeakScale(h)
  const preset = t.easing === "original flight" ? null : easings[t.easing]
  const ease = (step: number) => preset ?? ORIGINAL[step]
  // rotation eases back to 0 over the flight (left out entirely when there's none, like the original)
  const rot = (offset: number) => (t.startRotation ? ` rotate(${Math.round(t.startRotation * (1 - offset) * 100) / 100}deg)` : "")
  const o = t.overshoot / 100

  const frames: Keyframe[] =
    peak > s0 && peak > 1
      ? [
          { offset: 0, transform: `translate(${at(s0)}) scale(${s0})${rot(0)}`, easing: ease(0) },
          { offset: 0.1, transform: `translate(${at(Math.min(s0 * 1.3, peak))}) scale(${Math.min(s0 * 1.3, peak)})${rot(0.1)}`, easing: ease(1) },
          { offset: 0.42, transform: `translate(${at(peak)}) scale(${peak})${rot(0.42)}`, easing: ease(2) },
          { offset: 0.5, transform: `translate(${at(peak)}) scale(${peak * 0.98})${rot(0.5)}`, easing: ease(3) },
        ]
      : [{ offset: 0, transform: `translate(${at(s0)}) scale(${s0})${rot(0)}`, easing: ease(3) }]
  if (o > 0) frames.push({ offset: 0.88, transform: `translate(0px, 0px) scale(${1 + o})${rot(1)}`, easing: "ease-in-out" })
  frames.push({ offset: 1, transform: `translate(0px, 0px) scale(1)${rot(1)}` })

  const timing = { delay: t.delay * 1000, fill: "backwards" as const }
  const move = el.animate(frames, { ...timing, duration: t.duration * 1000 })
  const anims = [move]
  if (t.startOpacity < 1) {
    anims.push(el.animate([{ opacity: t.startOpacity }, { opacity: 1 }], { ...timing, duration: t.fadeDuration * 1000, easing: "ease-out" }))
  }
  for (const a of anims) a.playbackRate = rate

  if (t.lockDrag) el.style.pointerEvents = "none" // no dragging mid-air
  const unlock = () => {
    el.style.pointerEvents = ""
  }
  move.oncancel = unlock
  move.onfinish = () => {
    unlock()
    if (t.squash <= 0) return
    // quick squash-and-stretch of the box, anchored near the cup's base (it fills the top ~3/4 of the box)
    const s = t.squash / 100
    el.style.transformOrigin = "50% 75%"
    const squash = el.animate(
      [
        { transform: "scale(1)" },
        { offset: 0.3, transform: `scale(${1 + s}, ${1 - s})` },
        { offset: 0.65, transform: `scale(${1 - s / 2}, ${1 + s / 2})` },
        { transform: "scale(1)" },
      ],
      { duration: SQUASH_MS, easing: "ease-out" },
    )
    squash.playbackRate = rate
    squash.onfinish = squash.oncancel = () => {
      el.style.transformOrigin = ""
    }
  }
  return anims
}
