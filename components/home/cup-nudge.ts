/**
 * The idle nudge: a hint that the hero cup can be dragged (HeroCup.tsx).
 *
 * If nobody has touched the live 3D cup for `delay` seconds after it appears (and the hero is on screen), the cup
 * turns a little to the left and eases back, as if nudged by an invisible hand (stay-cup-scene.js nudge(), so it
 * goes through the cup's own smoothing), while a small ↻ arrow fades in beside it and out again afterwards.
 * Up to `repeats` more times, `gap` seconds apart, while nobody interacts. A real drag of the cup stops it for the
 * rest of the visit (sessionStorage). Any press cancels a nudge in progress at once.
 * Only on the live cup, never on the still. Reduced motion: no nudge, just the arrow, shown once, without fading.
 *
 * The "drag to turn me." caption's place, size and strength live here too (they're read by the CSS).
 *
 * Dev: tune these live with ?tune=nudge, then "copy values" and paste them here.
 */
import type { App } from "@/components/three/StayCup"
import { spaceEase, spaceEasingNames, type SpaceEasing } from "./the-space"

export const cupNudgeDefaults = {
  /** seconds of nobody touching the cup, after the live cup appears, before the first nudge */
  delay: 2,
  /** how far the cup turns to the left, in degrees */
  angle: 12,
  /** seconds for one nudge, out and back */
  duration: 1.4,
  /** how the turn speeds up and slows down (the site's easing presets) */
  easing: "smooth" as SpaceEasing,
  /** how many more times it may nudge after the first */
  repeats: 2,
  /** seconds between nudges */
  gap: 6,
  /** the ↻ arrow's size, px */
  arrowSize: 34,
  /** the arrow's position: from the middle of the cup box, as % of the box's width (−: left) … */
  arrowX: -30,
  /** … and % of its height (−: up) */
  arrowY: 30,
  /** how strong the arrow is at its fullest (0–1) */
  arrowOpacity: 0.85,
  // the "drag to turn me." caption under the cup (always there while the cup can be dragged)
  /** move it left (−) or right (+), px */
  captionX: 0,
  /** move it up (−) or down (+), px */
  captionY: 0,
  /** text size, px (the little arrow grows with it) */
  captionSize: 14,
  /** how strong it is (0–1; 1 = as designed) */
  captionOpacity: 1,
}
export type CupNudge = typeof cupNudgeDefaults
export const nudgeEasingNames = spaceEasingNames

/** the values the CSS reads (set on .hero-cup) */
export function cupNudgeCssVars(t: CupNudge): Record<string, string> {
  return {
    "--nudge-size": `${t.arrowSize}px`,
    "--nudge-x": `${t.arrowX}%`,
    "--nudge-y": `${t.arrowY}%`,
    "--nudge-opacity": String(t.arrowOpacity),
    "--caption-x": `${t.captionX}px`,
    "--caption-y": `${t.captionY}px`,
    "--caption-size": `${t.captionSize}px`,
    "--caption-opacity": String(t.captionOpacity),
  }
}

const KEY = "stay:cup-dragged"
/** has the visitor dragged the cup on this visit (this tab)? */
export function cupDraggedThisVisit(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1"
  } catch {
    return false
  }
}
export function rememberCupDragged() {
  try {
    sessionStorage.setItem(KEY, "1")
  } catch {}
}
/** dev only: forget the drag, so the nudge plays again */
export function forgetCupDragged() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {}
}

export type NudgeController = {
  /** the visitor dragged the cup: stop for the rest of the visit */
  dragged: () => void
  /** dev: start over now (first nudge right away) */
  replay: () => void
  /** unmount */
  stop: () => void
}

/**
 * Runs the nudges for one live cup. `box`: the cup's box (on screen or not), `arrow`: the ↻ element,
 * `tuning`: read fresh before each nudge, so the dev panel's changes apply to the next one.
 */
export function startCupNudge(app: App, box: HTMLElement, arrow: HTMLElement, tuning: () => CupNudge): NudgeController {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  let inView = true
  let timer = 0
  let played = 0
  let running = false
  let waiting = false // due, but the hero was off screen: plays (after the delay) once it's back
  let done = cupDraggedThisVisit()
  let fade: Animation | null = null

  let arrowOn = false
  let pressed = false // a finger / mouse button is down somewhere: never start a nudge then
  const showArrow = (ms: number) => {
    fade?.cancel()
    arrowOn = true
    fade = arrow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: "ease-out", fill: "forwards" })
  }
  const hideArrow = (ms: number) => {
    if (!arrowOn) return
    arrowOn = false
    fade?.cancel()
    if (!ms) {
      fade = null
      return
    }
    fade = arrow.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: "ease-in", fill: "forwards" })
  }

  const schedule = (seconds: number) => {
    window.clearTimeout(timer)
    if (!done) timer = window.setTimeout(fire, seconds * 1000)
  }
  /** may it nudge (again)? and how long to wait for the next one */
  const more = () => played === 0 || (!reduced && played <= tuning().repeats)
  const nextWait = () => (played === 0 ? tuning().delay : tuning().gap)
  const fire = () => {
    if (done || running || pressed) return // pressed: the release starts the wait again
    if (!inView || document.hidden) {
      waiting = true
      return
    }
    waiting = false
    const t = tuning()
    played++
    if (reduced) {
      // no motion: just the arrow, still, once (until the visitor drags)
      fade?.cancel()
      arrowOn = true
      fade = arrow.animate([{ opacity: 1 }], { duration: 0, fill: "forwards" })
      return
    }
    running = true
    showArrow(300)
    app.nudge({ angle: t.angle, duration: t.duration, ease: spaceEase(t.easing) }).then((finished) => {
      running = false
      hideArrow(finished ? 450 : 150) // (already hidden if a press cut it short)
      if (!pressed && more()) schedule(nextWait())
    })
  }

  // any press anywhere: cut a nudge in progress short at once (the scene hands its lean to the visitor) and hold
  // off while the press lasts; letting go counts as interaction, so the next nudge waits a full delay / gap from then
  const onPress = () => {
    pressed = true
    window.clearTimeout(timer)
    if (done) return
    if (running) {
      app.cancelNudge()
      hideArrow(150)
    }
  }
  const onRelease = () => {
    if (!pressed) return
    pressed = false
    if (!done && !running && more()) schedule(nextWait())
  }
  const opts = { capture: true, passive: true } as const
  window.addEventListener("pointerdown", onPress, opts)
  window.addEventListener("pointerup", onRelease, opts)
  window.addEventListener("pointercancel", onRelease, opts)

  const io = new IntersectionObserver(([en]) => {
    inView = en.isIntersecting
    if (inView && waiting) {
      waiting = false
      schedule(nextWait())
    }
  })
  io.observe(box)

  if (!done) schedule(tuning().delay)

  return {
    dragged() {
      if (done) return
      done = true
      rememberCupDragged()
      window.clearTimeout(timer)
      if (running) app.cancelNudge()
      hideArrow(reduced ? 0 : 150)
    },
    replay() {
      forgetCupDragged()
      done = false
      played = 0
      if (running) app.cancelNudge()
      hideArrow(0)
      schedule(0)
    },
    stop() {
      done = true
      window.clearTimeout(timer)
      window.removeEventListener("pointerdown", onPress, opts)
      window.removeEventListener("pointerup", onRelease, opts)
      window.removeEventListener("pointercancel", onRelease, opts)
      io.disconnect()
      if (running) app.cancelNudge()
      fade?.cancel()
    },
  }
}
