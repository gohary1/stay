/**
 * The "one more? we won't tell." thought bubble beside the hero cup (HeroCup.tsx): how it appears and goes.
 *
 * Appear ("spring pop"): once the cup's entrance flight has landed (+ `startDelay`; still-only devices:
 * + `stillDelay`), the small circle, the middle circle and the big bubble pop up one after another, each
 * growing out of the cup's side (bottom left) past full size and settling back; then the words pop in one by one.
 * Afterwards the big bubble floats gently up and down; the circles stay still.
 * Drag: when the cup is really dragged (if `exitOnDrag`), the pieces pop away in reverse order. Once the visitor
 * lets go, it pops back in (the same spring pop) as soon as the cup is upright again, and at most `returnMax` ms
 * after letting go. Pressing again before that holds it back until the next release. Every drag does the same.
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
  /** dragging the cup pops the bubble away until it's let go (off = it stays) */
  exitOnDrag: true,
  /** after letting go: it pops back once the cup is upright, but never later than this, ms */
  returnMax: 1500,
  /** ms each piece takes to pop away, and between them */
  exitDuration: 320,
  exitStagger: 90,
  /** how much a piece swells before it shrinks away */
  exitOvershoot: 1.12,
}
export type HeroBubble = typeof heroBubbleDefaults

const EASE = "cubic-bezier(.3,1.4,.5,1)"

export type BubbleController = {
  /** the cup's entrance lands in `ms` from now (0 = it already has); `stillOnly`: the visitor only gets the still cup */
  introDone: (ms: number, stillOnly: boolean) => void
  /** the visitor really dragged the cup */
  dragged: () => void
  /** runs `cb` once the bubble has fully appeared (or straight away if it never will); returns a cancel function */
  onSettled: (cb: () => void) => () => void
  /** dev: play it again now */
  replay: () => void
  /** dev: the float's numbers changed */
  refreshFloat: () => void
  stop: () => void
}

/**
 * `root`: the bubble's wrapper (.hero-bubble) holding .hero-bubble__dot--s / --m, .hero-bubble__big and its
 * .hero-bubble__word spans. `tuning` is read fresh each time it plays. `isUpright`: is the cup back in its place?
 */
export function startHeroBubble(root: HTMLElement, tuning: () => HeroBubble, isUpright: () => boolean = () => true): BubbleController {
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches
  const small = root.querySelector<HTMLElement>(".hero-bubble__dot--s")
  const middle = root.querySelector<HTMLElement>(".hero-bubble__dot--m")
  const big = root.querySelector<HTMLElement>(".hero-bubble__big")
  const words = [...root.querySelectorAll<HTMLElement>(".hero-bubble__word")]
  const pieces = [small, middle, big].filter((p): p is HTMLElement => !!p)

  // waiting: for the cup / its timer · due: time's up but the hero is off screen · in: popping / shown
  // gone: popped away by a drag, comes back after the release (`away` = waiting for that release)
  let state: "waiting" | "due" | "in" | "gone" = "waiting"
  let settled = false
  let away = false
  let pressed = false
  let timer = 0
  let backTimer = 0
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
    window.clearTimeout(backTimer)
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

  // let go after a drag: back as soon as the cup is upright, at most returnMax ms later
  const comeBackSoon = () => {
    window.clearTimeout(backTimer)
    const t0 = performance.now()
    const check = () => {
      if (pressed || state !== "gone") return // pressed again: the next release starts over
      if (isUpright() || performance.now() - t0 >= tuning().returnMax) {
        away = false
        if (inView) play()
        else setState("due") // plays when the hero is back
        return
      }
      backTimer = window.setTimeout(check, 50)
    }
    check()
  }
  const onDown = () => {
    pressed = true
    window.clearTimeout(backTimer)
  }
  const onUp = () => {
    pressed = false
    if (away && state === "gone") comeBackSoon()
  }
  const opts = { capture: true, passive: true } as const
  window.addEventListener("pointerdown", onDown, opts)
  window.addEventListener("pointerup", onUp, opts)
  window.addEventListener("pointercancel", onUp, opts)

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
      if (!tuning().exitOnDrag) return
      away = true // comes back once they let go (onUp)
      settled = false // the nudge waits for it to be back in full
      if (state !== "in") {
        // not showing (yet, or already gone): stays hidden until the release
        clear()
        setState("gone")
        return
      }
      // leave from where the float has it right now (no jump back to the middle)
      const at = float && big ? getComputedStyle(big).transform : "none"
      clear()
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
      // away from now on (a quick release must find it "gone"); the pop-away animations keep the pieces visible
      // until they end, then the CSS keeps them hidden
      setState("gone")
      settleTimer = window.setTimeout(() => {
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
      away = false
      play()
    },
    refreshFloat: startFloat,
    stop() {
      clear()
      window.removeEventListener("pointerdown", onDown, opts)
      window.removeEventListener("pointerup", onUp, opts)
      window.removeEventListener("pointercancel", onUp, opts)
      io.disconnect()
      waiting.clear()
    },
  }
}
