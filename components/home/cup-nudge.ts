/**
 * The idle nudge: a hint that the hero cup can be dragged (HeroCup.tsx).
 *
 * If nobody has touched the live 3D cup for `delay` seconds after it appears (and the hero is on screen), the cup
 * turns a little to the left and eases back, as if nudged by an invisible hand (stay-cup-scene.js nudge(), so it
 * goes through the cup's own smoothing), while a small ↻ arrow fades in beside it and out again afterwards.
 * Up to `repeats` more times, `gap` seconds apart, while nobody interacts. Any press cancels a nudge in progress at
 * once, and nothing nudges while a finger / mouse button is down. A drag only pauses it: after the visitor lets go,
 * the cup heads back upright (`returnDelay`, `returnSpeed`: quick, so it's home ~1 s after a normal drag), the
 * thought bubble pops back in, and `afterDrag` seconds after that it nudges again (+ `repeats`). It waits for upright on purpose: a nudge
 * on a cup that's still swinging back is lost in that movement, and looks like no nudge at all.
 * Only on the live cup, never on the still. Reduced motion: no nudge, just the arrow, shown once, without fading.
 * It never starts while the "one more? we won't tell." bubble is still popping in: its first wait (`delay`) counts
 * from when the bubble has fully appeared (hero-bubble.ts; `after` below).
 *
 * The "drag to turn me." caption's and the "one more? we won't tell." sticker's place, size and strength live
 * here too (they're read by the CSS).
 *
 * Dev: tune these live with ?tune=nudge, then "copy values" and paste them here.
 */
import type { App } from "@/components/three/StayCup"
import { spaceEase, spaceEasingNames, type SpaceEasing } from "./the-space"

export const cupNudgeDefaults = {
  /** seconds of nobody touching the cup, after the live cup appears, before the first nudge */
  delay: 1.1,
  /** how far the cup turns to the left, in degrees */
  angle: 18.5,
  /** seconds for one nudge, out and back */
  duration: 1.35,
  /** how the turn speeds up and slows down (the site's easing presets) */
  easing: "smooth" as SpaceEasing,
  /** after letting go of a drag: seconds the cup holds its tilt before heading back upright … */
  returnDelay: 0.25,
  /** … how fast it then comes back (higher = quicker; 2.2 = the old, slow return) … */
  returnSpeed: 4,
  /** … and seconds after it's upright again before it nudges (all three together: ~1.3–1.5 s after letting go) */
  afterDrag: 0.15,
  /** how many more times it may nudge after the first */
  repeats: 2,
  /** seconds between nudges */
  gap: 6,
  /** the ↻ arrow's size, px */
  arrowSize: 16,
  /** the arrow's position: from the middle of the cup box, as % of the box's width (−: left) … */
  arrowX: -30,
  /** … and % of its height (−: up) */
  arrowY: 30,
  /** how strong the arrow is at its fullest (0–1) */
  arrowOpacity: 0.85,
  // the "drag to turn me." caption under the cup (always there while the cup can be dragged)
  /** move it left (−) or right (+), px */
  captionX: 6,
  /** move it up (−) or down (+), px */
  captionY: 0,
  /** text size, px (the little arrow grows with it) */
  captionSize: 11.5,
  /** how strong it is (0–1; 1 = as designed) */
  captionOpacity: 1,
  // the "one more? we won't tell." sticker beside the cup. Moves on top of its own place for each screen size
  // (phones put it lower), so 0 / 0 / 1 = as designed everywhere.
  /** move it left (−) or right (+), px */
  stickerX: 17,
  /** move it up (−) or down (+), px */
  stickerY: 33,
  /** size (1 = as designed) */
  stickerScale: 0.75,
  /** tilt, degrees (+: clockwise) */
  stickerTilt: 24,
  /** how strong it is (0–1) */
  stickerOpacity: 0.8,
}
export type CupNudge = typeof cupNudgeDefaults

/**
 * The arrow, caption and sticker differ per screen size (the cup nudge's timing above is the same everywhere).
 * `cupNudgeDefaults` above is the laptop set (also tablets); these two replace the screen-dependent bits:
 *   phone     < 768px
 *   desktop   ≥ DESKTOP_FROM px (the same switch point as the big-screen hero look in hero-tuning.ts)
 */
export const cupNudgePhone: Partial<CupNudge> = {
  arrowSize: 16,
  arrowX: -33,
  arrowY: 24,
  arrowOpacity: 0.5,
  captionX: -3,
  captionY: -57,
  captionSize: 10,
  captionOpacity: 0.8,
  stickerX: 17,
  stickerY: -72,
  stickerScale: 0.75,
  stickerTilt: 24,
  stickerOpacity: 0.8,
}
export const cupNudgeDesktop: Partial<CupNudge> = {
  arrowSize: 17,
  captionX: 7,
  captionY: -37,
  stickerX: 1,
  stickerY: 66,
  stickerScale: 1,
  stickerTilt: 17,
  stickerOpacity: 0.7,
}
const DESKTOP_FROM = 1862

/** the CSS that sets the arrow / caption / sticker variables per screen size (a <style> in HeroCup.tsx) */
export function cupNudgeCss(): string {
  const set = (o: Partial<CupNudge>) =>
    Object.entries(cupNudgeCssVars({ ...cupNudgeDefaults, ...o }))
      .map(([k, v]) => `${k}:${v}`)
      .join(";")
  return (
    `.hero-cup{${set({})}}` +
    `@media (max-width:767.98px){.hero-cup{${set(cupNudgePhone)}}}` +
    `@media (min-width:${DESKTOP_FROM}px){.hero-cup{${set(cupNudgeDesktop)}}}`
  )
}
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
    "--sticker-x": `${t.stickerX}px`,
    "--sticker-y": `${t.stickerY}px`,
    "--sticker-scale": String(t.stickerScale),
    "--sticker-tilt": `${t.stickerTilt}deg`,
    "--sticker-opacity": String(t.stickerOpacity),
  }
}

export type NudgeController = {
  /** the visitor dragged the cup: pause, and start over once they've let go and the cup is upright again */
  dragged: () => void
  /** dev: the tuning changed (applies the cup's return settings now) */
  retune: () => void
  /** dev: start over now (first nudge right away) */
  replay: () => void
  /** unmount */
  stop: () => void
}

/**
 * Runs the nudges for one live cup. `box`: the cup's box (on screen or not), `arrow`: the ↻ element,
 * `tuning`: read fresh before each nudge, so the dev panel's changes apply to the next one.
 * `after(cb)`: calls cb once nudging may begin (the bubble has appeared), returns a cancel function.
 */
export function startCupNudge(
  app: App,
  box: HTMLElement,
  arrow: HTMLElement,
  tuning: () => CupNudge,
  after: (cb: () => void) => () => void = (cb) => (cb(), () => {}),
): NudgeController {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  let inView = true
  let timer = 0
  let played = 0
  let running = false
  let waiting = false // due, but the hero was off screen: plays (after the delay) once it's back
  let done = false // unmounted
  let held = true // until the bubble has appeared: no nudge, no timer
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

  // the cup is back in its place: upright (within ~2°) and not still turning from a flick
  const upright = () => {
    const { q, flingV } = app.state
    return 2 * Math.acos(Math.min(1, Math.abs(q.w))) < 0.035 && flingV.lengthSq() === 0
  }
  /** waits until the cup is upright, then `seconds` more, then nudges */
  const schedule = (seconds: number) => {
    window.clearTimeout(timer)
    if (done || held) return
    const wait = () => {
      timer = upright() ? window.setTimeout(fire, seconds * 1000) : window.setTimeout(wait, 50)
    }
    wait()
  }
  // how the cup comes back after a drag (the scene's own setting, changed live)
  const applyReturn = () => app.setReturn(tuning().returnDelay, tuning().returnSpeed)
  applyReturn()
  let justDragged = false // the press now ending was a drag of the cup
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
    if (justDragged) {
      // let go of a drag: the thought bubble pops back first; once it's fully back (and the cup is upright),
      // nudge again `afterDrag` seconds later
      justDragged = false
      if (done || running) return
      held = true
      unhold()
      unhold = after(() => {
        held = false
        if (!pressed) schedule(tuning().afterDrag)
      })
      return
    }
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

  let unhold = after(() => {
    held = false
    if (!pressed) schedule(tuning().delay)
  })

  return {
    dragged() {
      if (done) return
      played = 0 // a fresh round once they let go (the release schedules it: see onRelease)
      justDragged = true
      waiting = false
      window.clearTimeout(timer)
      if (running) app.cancelNudge()
      hideArrow(reduced ? 0 : 150)
    },
    retune: applyReturn,
    replay() {
      held = false
      played = 0
      if (running) app.cancelNudge()
      hideArrow(0)
      schedule(0)
    },
    stop() {
      done = true
      unhold()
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
