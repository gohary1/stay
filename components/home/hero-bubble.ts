/**
 * The "one more? we won't tell." thought bubble beside the hero cup (HeroCup.tsx): how it appears and goes.
 *
 * Appear ("spring pop"): once the cup's entrance flight has landed (+ `startDelay`; still-only devices:
 * + `stillDelay`), the small circle, the middle circle and the big bubble pop up one after another, each
 * growing out of the cup's side (bottom left) past full size and settling back; then the words pop in one by one.
 * Afterwards the big bubble floats gently up and down; the circles stay still.
 * Leave: on the first real drag of the cup (if `exitOnDrag`), the pieces pop away in reverse order and stay
 * gone for the rest of the visit (sessionStorage).
 * Hero off screen when it's due: it waits, and plays when the hero is back.
 * Reduced motion: no scaling or floating, everything fades in together (200 ms), and out (150 ms).
 * Only transform + opacity move. Until it plays, the pieces sit in their place at opacity 0 (globals.css).
 *
 * Dev: tune these live with ?tune=bubble, then "copy values" and paste them here.
 */

export const heroBubbleDefaults = {
  /** ms after the cup's entrance has landed (live / loading 3D cup) */
  startDelay: 300,
  /** ms after the entrance has landed, on devices that only get the still cup */
  stillDelay: 600,
  /** how far past full size the circles and bubble grow before settling (1.2 = 20%) */
  overshoot: 1.2,
  /** ms each piece takes to pop */
  smallDuration: 350,
  middleDuration: 380,
  bigDuration: 480,
  /** ms after the small circle that the middle circle starts … */
  middleStart: 140,
  /** … and the big bubble */
  bigStart: 300,
  /** ms (from the small circle) when the first word pops, then one every `wordStagger` ms */
  wordStart: 650,
  wordStagger: 120,
  wordDuration: 380,
  /** the words start at this size … */
  wordFrom: 0.4,
  /** … and grow to this before settling at 1 */
  wordOvershoot: 1.15,
  /** px the big bubble floats up and down once settled (0 = still) */
  floatDistance: 4,
  /** ms for one way (up, or down) */
  floatDuration: 1800,
  /** the first drag of the cup pops the bubble away (off = it stays) */
  exitOnDrag: true,
  /** ms each piece takes to pop away, and between them */
  exitDuration: 320,
  exitStagger: 90,
  /** how much a piece swells before it shrinks away */
  exitOvershoot: 1.12,
}
export type HeroBubble = typeof heroBubbleDefaults

const EASE = "cubic-bezier(.3,1.4,.5,1)"
const KEY = "stay:bubble-gone"

function goneThisVisit(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1"
  } catch {
    return false
  }
}
function rememberGone() {
  try {
    sessionStorage.setItem(KEY, "1")
  } catch {}
}
function forgetGone() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {}
}

export type BubbleController = {
  /** the cup's entrance lands in `ms` from now (0 = it already has); `stillOnly`: the visitor only gets the still cup */
  introDone: (ms: number, stillOnly: boolean) => void
  /** the visitor really dragged the cup */
  dragged: () => void
  /** runs `cb` once the bubble has fully appeared (or straight away if it never will); returns a cancel function */
  onSettled: (cb: () => void) => () => void
  /** dev: forget it was dismissed and play it again now */
  replay: () => void
  /** dev: the float's numbers changed */
  refreshFloat: () => void
  stop: () => void
}

/**
 * `root`: the bubble's wrapper (.hero-bubble) holding .hero-bubble__dot--s / --m, .hero-bubble__big and its
 * .hero-bubble__word spans. `tuning` is read fresh each time it plays.
 */
export function startHeroBubble(root: HTMLElement, tuning: () => HeroBubble): BubbleController {
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches
  const small = root.querySelector<HTMLElement>(".hero-bubble__dot--s")
  const middle = root.querySelector<HTMLElement>(".hero-bubble__dot--m")
  const big = root.querySelector<HTMLElement>(".hero-bubble__big")
  const words = [...root.querySelectorAll<HTMLElement>(".hero-bubble__word")]
  const pieces = [small, middle, big].filter((p): p is HTMLElement => !!p)

  // waiting: for the cup / its timer · due: time's up but the hero is off screen · in: popping / shown · gone
  let state: "waiting" | "due" | "in" | "gone" = goneThisVisit() ? "gone" : "waiting"
  let settled = state === "gone"
  let timer = 0
  let settleTimer = 0
  let inView = true
  let anims: Animation[] = []
  let float: Animation | null = null
  const waiting = new Set<() => void>()

  const setState = (s: typeof state) => {
    state = s
    root.dataset.bubble = s === "in" ? "in" : s === "gone" ? "gone" : ""
  }
  setState(state)

  const settle = () => {
    if (settled) return
    settled = true
    for (const cb of waiting) cb()
    waiting.clear()
  }
  const clear = () => {
    window.clearTimeout(timer)
    window.clearTimeout(settleTimer)
    for (const a of anims) a.cancel()
    anims = []
    float?.cancel()
    float = null
  }

  const startFloat = () => {
    float?.cancel()
    float = null
    const t = tuning()
    if (!big || reduced() || state !== "in" || !t.floatDistance) return
    float = big.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-t.floatDistance}px)` }], {
      duration: t.floatDuration,
      easing: "ease-in-out",
      direction: "alternate",
      iterations: Infinity,
    })
  }

  const play = () => {
    clear()
    setState("in")
    const t = tuning()
    if (reduced()) {
      anims = pieces.map((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" }))
      settleTimer = window.setTimeout(settle, 200)
      return
    }
    const pop = (el: HTMLElement, from: number, peak: number, duration: number, delay: number) =>
      el.animate(
        [
          { transform: `scale(${from})`, opacity: 0, easing: EASE },
          { transform: `scale(${peak})`, opacity: 1, offset: 0.6, easing: EASE },
          { transform: "scale(1)", opacity: 1 },
        ],
        { duration, delay, fill: "backwards" },
      )
    const list: [HTMLElement | null, number, number][] = [
      [small, t.smallDuration, 0],
      [middle, t.middleDuration, t.middleStart],
      [big, t.bigDuration, t.bigStart],
    ]
    for (const [el, duration, delay] of list) if (el) anims.push(pop(el, 0, t.overshoot, duration, delay))
    words.forEach((w, i) => anims.push(pop(w, t.wordFrom, t.wordOvershoot, t.wordDuration, t.wordStart + i * t.wordStagger)))
    const end = Math.max(0, ...anims.map((a) => Number(a.effect?.getComputedTiming().endTime) || 0))
    settleTimer = window.setTimeout(() => {
      for (const a of anims) a.cancel() // done: the pieces rest at their natural, settled state
      anims = []
      startFloat()
      settle()
    }, end)
  }

  const due = () => {
    if (state !== "waiting" && state !== "due") return
    if (inView) play()
    else setState("due") // plays when the hero is back
  }

  const io = new IntersectionObserver(([en]) => {
    inView = en.isIntersecting
    if (inView && state === "due") play()
  })
  io.observe(root.closest(".hero-cup") ?? root)

  return {
    introDone(ms, stillOnly) {
      if (state !== "waiting") return
      const t = tuning()
      window.clearTimeout(timer)
      timer = window.setTimeout(due, Math.max(0, ms) + (stillOnly ? t.stillDelay : t.startDelay))
    },
    dragged() {
      if (state === "gone" || !tuning().exitOnDrag) return
      rememberGone()
      if (state !== "in") {
        // dragged before it appeared: it just never does
        clear()
        setState("gone")
        settle()
        return
      }
      // leave from where the float has it right now (no jump back to the middle)
      const at = float && big ? getComputedStyle(big).transform : "none"
      clear()
      settle()
      const t = tuning()
      const from = (el: HTMLElement) => (el === big && at !== "none" ? `${at} ` : "")
      const order = [big, middle, small].filter((p): p is HTMLElement => !!p)
      let end: number
      if (reduced()) {
        anims = order.map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-in", fill: "forwards" }))
        end = 150
      } else {
        anims = order.map((el, i) =>
          el.animate(
            [
              { transform: `${from(el)}scale(1)`, opacity: 1, easing: "ease-out" },
              { transform: `${from(el)}scale(${t.exitOvershoot})`, opacity: 1, offset: 0.35, easing: "cubic-bezier(.5,0,.75,0)" },
              { transform: `${from(el)}scale(0)`, opacity: 0 },
            ],
            { duration: t.exitDuration, delay: i * t.exitStagger, fill: "both" },
          ),
        )
        end = t.exitDuration + (order.length - 1) * t.exitStagger
      }
      settleTimer = window.setTimeout(() => {
        setState("gone") // hidden by the CSS from here on
        for (const a of anims) a.cancel()
        anims = []
      }, end)
    },
    onSettled(cb) {
      if (settled) {
        cb()
        return () => {}
      }
      waiting.add(cb)
      return () => waiting.delete(cb)
    },
    replay() {
      forgetGone()
      play()
    },
    refreshFloat: startFloat,
    stop() {
      clear()
      io.disconnect()
      waiting.clear()
    },
  }
}
