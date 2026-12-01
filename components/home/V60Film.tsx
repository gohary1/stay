"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { useLenis } from "lenis/react"
import { ourCorner } from "@/content/home"
import { Label } from "@/components/ui/Typography"
import type { FilmSceneHandle } from "@/components/three/V60FilmScene"
import {
  bezier,
  clamp01,
  curveOf,
  filmBandAt,
  filmLengthVars,
  FILM_PHONE_MAX,
  v60FilmDefaults,
  type V60FilmTuning,
} from "./v60-film"
import { filmScroll, installFilmLinks } from "./film-scroll"
import { wants3D } from "@/components/three/device-gate"

// three.js only runs in the browser — load it after the page
// through components/three/scenes.ts, shared with the hero cup: one copy of three.js for both
const V60FilmScene = dynamic(() => import("@/components/three/scenes").then((m) => m.V60FilmScene), { ssr: false })
// DEV ONLY: the film's group for the shared tuning panel (?tune=pour)
const loadFilmTune = process.env.NODE_ENV === "development" ? () => import("./dev/v60-film-tune") : null

const { pour, steps } = ourCorner
const WORDS = steps.map((s) => s.title)
const COUNT = steps.length
const pad = (n: number) => String(n).padStart(2, "0")
const stickerSplit = pour.sticker.lastIndexOf(" ")

const REDUCE = "(prefers-reduced-motion: reduce)"
const subscribeReduce = (cb: () => void) => {
  const mq = window.matchMedia(REDUCE)
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}
const getReduce = () => window.matchMedia(REDUCE).matches
const noSubscribe = () => () => {}

/** the film's five shots as still images (scripts/render-film-stills.mjs): establish, grind, bloom, pour, wait.
 *  Shown instead of the 3D on devices that fail the 3D gate (components/three/device-gate.ts) and with reduced motion. */
const SHOTS = 5
const filmStill = (look: "phone" | "wide", i: number) => `/images/film/film-${look}-${i}.webp`

/**
 * Resting spots: per chapter, from where the camera has arrived (and the text is fully in)
 * to where the text starts fading out. Plus the very start (the intro).
 */
function restSpots(moveShare: number) {
  const spots: [number, number][] = [[0, 0]]
  for (let c = 0; c < COUNT; c++) {
    const a = c + Math.max(moveShare, 0.37)
    spots.push([a, c === COUNT - 1 ? COUNT : Math.max(a, c + 0.88)])
  }
  return spots
}

/**
 * "our corner" chapter film. The stage pins (sticky inside a tall wrapper, pure CSS in globals.css)
 * and scrolling drives the camera through five shots: establish → grind → bloom → pour → wait.
 * - Scroll position → film position p (0..4), eased so the camera glides instead of stepping, with a
 *   speed limit so fast flicks never whip it. All text follows p (the camera), never the raw scroll.
 * - When scrolling stops mid camera-move, it settles gently on the nearest resting shot (if close).
 * - #links that cross the film jump under a cream curtain (film-scroll.ts); "skip ↓" does the same.
 * - This file moves the HTML layers (intro, chapter text, progress, sticker); the 3D film is
 *   V60FilmScene, which only renders when this loop asks it to (so it pauses off screen).
 * - The four chapters are real text (h3 + line each), stacked bottom-left and faded in one at a time.
 * - Reduced motion: no pinning, no camera moves — the wide "wait" shot once, the chapters as a list below.
 */
export function V60Film() {
  const filmRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const introRef = useRef<HTMLElement>(null)
  const hintRef = useRef<HTMLParagraphElement>(null)
  const stickerRef = useRef<HTMLParagraphElement>(null)
  const chapRefs = useRef<(HTMLLIElement | null)[]>([])
  const progRefs = useRef<(HTMLDivElement | null)[]>([])
  const fillRefs = useRef<(HTMLElement | null)[]>([])
  const scene = useRef<FilmSceneHandle | null>(null)
  const tuning = useRef<V60FilmTuning>(v60FilmDefaults)
  const forced = useRef<number | null>(null)

  // Lenis (the site's smooth scroll): jumps and the settle go through it, so it never fights them
  const lenis = useLenis()
  useEffect(() => {
    filmScroll.lenis = lenis ?? null
    return () => {
      filmScroll.lenis = null
    }
  }, [lenis])

  // #links that cross the film (nav, "skip ↓", footer …) → curtain jump
  useEffect(() => {
    const film = filmRef.current
    const stage = stageRef.current
    if (!film || !stage) return
    return installFilmLinks(
      film,
      () => film.offsetHeight - stage.offsetHeight,
      () => ({ fadeIn: tuning.current.curtainIn, fadeOut: tuning.current.curtainOut }),
    )
  }, [])

  const still = useSyncExternalStore(subscribeReduce, getReduce, () => false)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const handleReady = useCallback((h: FilmSceneHandle) => {
    scene.current = h
    setStatus("ready")
  }, [])
  const handleError = useCallback(() => setStatus("error"), [])

  // 3D or stills: the same device gate as the hero cup; reduced motion always gets the still "wait" shot
  const capable = useSyncExternalStore(noSubscribe, wants3D, () => true)
  const use3D = capable && !still
  const stillsRef = useRef<(HTMLImageElement | null)[]>([])
  // the stills also bridge the wait on 3D devices: shown until the 3D film is ready, then faded out and removed
  const [stillShown, setStillShown] = useState(false)
  const [stillsGone, setStillsGone] = useState(false)
  const stillsHidden = use3D && status === "ready"

  // getting ready before the visitor arrives:
  // - 3D: within ~3 screens the film starts preparing, one small step at a time at quiet moments (V60FilmScene);
  //   within ~1.5 screens the steps stop waiting (urgent)
  // - stills: the images load within ~1.5 screens
  const [prep, setPrep] = useState(false)
  const [near, setNear] = useState(false)
  const urgent = useRef(false)
  useEffect(() => {
    const el = filmRef.current
    if (!el) return
    const far = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setPrep(true)
        far.disconnect()
      },
      { rootMargin: "300% 0px" },
    )
    const close = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        urgent.current = true
        setPrep(true)
        setNear(true)
        close.disconnect()
      },
      { rootMargin: "150% 0px" },
    )
    far.observe(el)
    close.observe(el)
    return () => {
      far.disconnect()
      close.disconnect()
    }
  }, [])

  // the film loop: runs only while the section is on screen
  useEffect(() => {
    const film = filmRef.current
    const stage = stageRef.current
    if (!film || !stage || still) return
    const phone = window.matchMedia(`(max-width: ${FILM_PHONE_MAX}px)`)
    const bouncy = curveOf("bouncy")
    const written = new Map<HTMLElement, Record<string, string>>()
    const set = (el: HTMLElement | null, prop: "opacity" | "transform", v: string) => {
      if (!el) return
      const prev = written.get(el) ?? {}
      if (prev[prop] === v) return
      prev[prop] = v
      written.set(el, prev)
      el.style[prop] = v
    }

    const apply = (p: number, passing: boolean) => {
      const introOp = 1 - clamp01(p / 0.35)
      set(introRef.current, "opacity", introOp.toFixed(3))
      set(introRef.current, "transform", `translateY(${(-p * 40).toFixed(1)}px)`)
      set(hintRef.current, "opacity", (0.6 * introOp).toFixed(3))
      const c = Math.min(COUNT - 1, Math.floor(p))
      const inChap = clamp01((p - c - 0.12) / 0.25) * (c === COUNT - 1 ? 1 : 1 - clamp01((p - c - 0.88) / 0.12))
      chapRefs.current.forEach((el, i) => {
        const o = i === c && !passing ? inChap : 0
        set(el, "opacity", o.toFixed(3))
        set(el, "transform", `translateY(${((1 - o) * 24).toFixed(1)}px)`)
      })
      progRefs.current.forEach((el, i) => {
        if (el && el.hasAttribute("data-on") !== (i === c)) el.toggleAttribute("data-on", i === c)
        const fill = clamp01(p - i).toFixed(3)
        set(fillRefs.current[i], "transform", phone.matches ? `scaleX(${fill})` : `scaleY(${fill})`)
      })
      // stills (devices without the 3D): the shot the camera is moving to fades in over the one it left
      if (stillsRef.current.length) {
        const ms = Math.max(tuning.current[filmBandAt(window.innerWidth)].moveShare, 0.05)
        const ch = Math.min(COUNT - 1, Math.floor(p))
        const into = passing ? 1 : clamp01((p - ch) / ms)
        const base = passing ? SHOTS - 1 : ch
        stillsRef.current.forEach((el, i) => set(el, "opacity", i === base ? "1" : i === base + 1 && !passing ? into.toFixed(3) : "0"))
      }
      const st = clamp01((p - (COUNT - 0.5)) / 0.25)
      const pop = passing ? 0 : st < 1 ? bezier(st, bouncy) : 1
      set(stickerRef.current, "transform", `rotate(-7deg) scale(${pop.toFixed(3)})`)
    }

    const pinnedLength = () => Math.max(1, film.offsetHeight - stage.offsetHeight)

    // reload / back button: until the visitor does anything, a big gap means the browser put the
    // page back somewhere — take that spot directly instead of gliding there
    let restoring = true
    const restoreUntil = performance.now() + 1500
    const userActed = () => {
      restoring = false
    }

    let raf = 0
    let last = 0
    let p = -1
    let pinned = false
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 0
      last = now
      const T = tuning.current
      const r = film.getBoundingClientRect()
      const target = clamp01(-r.top / pinnedLength()) * COUNT
      if (restoring && now > restoreUntil) restoring = false
      if (forced.current != null) p = forced.current
      else if (p < 0 || filmScroll.snap || (restoring && Math.abs(target - p) > 0.25)) {
        p = target // first frame, after a jump, or a restored scroll position: start right there
        filmScroll.snap = false
      } else {
        // glide towards the scroll position, but never faster than the speed limit
        const step = (target - p) * (1 - Math.exp(-dt * T.follow))
        const cap = T.maxChaptersPerSecond * dt
        p += Math.max(-cap, Math.min(cap, step))
      }
      const nowPinned = r.top <= 1 && r.bottom >= stage.offsetHeight - 1
      if (nowPinned !== pinned) {
        pinned = nowPinned
        stage.toggleAttribute("data-pinned", pinned)
      }
      if (filmScroll.passing) {
        // jumping past: a still of the wide "wait" shot, no texts, the pour paused (dt 0)
        apply(p, true)
        scene.current?.frame(COUNT - 1e-4, 0)
        return
      }
      apply(p, false)
      scene.current?.frame(p, dt)
    }
    const start = () => {
      if (!raf) {
        p = -1 // coming back on screen: start from where the page is, never glide from an old spot
        raf = requestAnimationFrame(tick)
      }
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
      last = 0
    }

    // ---------- gentle settle: scrolling stopped mid-move → glide to the nearest resting shot, if close
    let touches = 0
    let barDrag = false
    let settling = false
    let quiet = 0
    const trySettle = () => {
      window.clearTimeout(quiet)
      settling = false
      const T = tuning.current
      if (!T.settle || touches > 0 || barDrag || filmScroll.passing || forced.current != null) return
      if (filmScroll.lenis?.isScrolling) return // still moving
      const r = film.getBoundingClientRect()
      const len = pinnedLength()
      const raw = (-r.top / len) * COUNT
      if (raw <= 0.001 || raw >= COUNT - 0.001) return // not inside the pinned film
      let best = 0
      let bestD = Infinity
      for (const [a, b] of restSpots(T[filmBandAt(window.innerWidth)].moveShare)) {
        if (raw >= a - 0.005 && raw <= b + 0.005) return // already resting
        for (const e of [a, b]) {
          const d = Math.abs(raw - e)
          if (d < bestD) {
            bestD = d
            best = e
          }
        }
      }
      if (bestD > T.settleRange) return
      const y = window.scrollY + r.top + (best / COUNT) * len
      settling = true
      if (filmScroll.lenis) filmScroll.lenis.scrollTo(y)
      else window.scrollTo({ top: y, behavior: "smooth" })
    }
    const onScroll = () => {
      window.clearTimeout(quiet)
      quiet = window.setTimeout(trySettle, 150) // for browsers without scrollend
    }
    const cancelSettle = () => {
      if (!settling) return
      settling = false
      // the visitor takes over: stop the glide right where it is
      filmScroll.lenis?.scrollTo(window.scrollY, { immediate: true, force: true })
    }
    const onTouch = (e: TouchEvent) => {
      touches = e.touches.length
      userActed()
      if (e.type === "touchstart") cancelSettle()
    }
    const onPointerDown = (e: PointerEvent) => {
      userActed()
      if (e.pointerType === "mouse" && e.clientX >= document.documentElement.clientWidth) {
        barDrag = true // on the scrollbar
        cancelSettle()
      }
    }
    const onPointerUp = () => {
      if (!barDrag) return
      barDrag = false
      onScroll()
    }
    const onPointerMove = (e: PointerEvent) => {
      if (barDrag && e.buttons === 0) onPointerUp()
    }
    const listen = { passive: true } as const
    window.addEventListener("scrollend", trySettle)
    window.addEventListener("scroll", onScroll, listen)
    window.addEventListener("touchstart", onTouch, listen)
    window.addEventListener("touchend", onTouch, listen)
    window.addEventListener("touchcancel", onTouch, listen)
    window.addEventListener("pointerdown", onPointerDown, listen)
    window.addEventListener("pointerup", onPointerUp, listen)
    window.addEventListener("pointermove", onPointerMove, listen)
    window.addEventListener("wheel", userActed, listen)
    window.addEventListener("keydown", userActed, listen)

    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()))
    io.observe(film)

    if (process.env.NODE_ENV === "development") {
      // for testing / screenshots: window.__v60Film(2.7) jumps the film, window.__v60Film(null) hands it back to the scroll
      ;(window as unknown as { __v60Film?: (v: number | null) => void }).__v60Film = (v) => {
        forced.current = v
      }
    }

    return () => {
      stop()
      io.disconnect()
      window.clearTimeout(quiet)
      window.removeEventListener("scrollend", trySettle)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("touchstart", onTouch)
      window.removeEventListener("touchend", onTouch)
      window.removeEventListener("touchcancel", onTouch)
      window.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("pointerup", onPointerUp)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("wheel", userActed)
      window.removeEventListener("keydown", userActed)
      stage.removeAttribute("data-pinned")
      // switching to reduced motion: drop the inline styles so the CSS list layout shows
      for (const el of written.keys()) {
        el.style.opacity = ""
        el.style.transform = ""
      }
    }
  }, [still])

  // dev + ?tune=pour: let the panel drive the film
  useEffect(() => {
    if (!loadFilmTune || !new URLSearchParams(window.location.search).has("tune")) return
    let off: (() => void) | undefined
    let gone = false
    loadFilmTune().then((m) => {
      if (gone) return
      off = m.registerV60FilmTuning({
        set: (values) => {
          tuning.current = values
          const film = filmRef.current
          if (film) for (const [k, v] of Object.entries(filmLengthVars(values))) film.style.setProperty(k, v)
        },
      })
    })
    return () => {
      gone = true
      off?.()
    }
  }, [])

  return (
    // data-nav-hide: the top nav stays out of the way for the whole film (Nav.tsx)
    <div ref={filmRef} className="film" data-nav-hide="" style={filmLengthVars(v60FilmDefaults)}>
      <div ref={stageRef} className="film-stage">
        {/* the 3D box (decorative): canvas, loading text and sticker */}
        <div className="film-canvas" aria-hidden="true">
          {use3D && prep && (
            <V60FilmScene
              src={pour.src}
              words={WORDS}
              tuning={tuning}
              still={false}
              urgent={urgent}
              onReady={handleReady}
              onError={handleError}
            />
          )}
          {/* the five shots as pictures, cross-faded by scroll: always on devices without the 3D (reduced motion:
              only the wide "wait" shot); on 3D devices only until the 3D is ready, then they fade out */}
          {near && !stillsGone && (
            <div
              className="film-stills"
              data-hidden={stillsHidden || undefined}
              onTransitionEnd={() => {
                if (stillsHidden) {
                  stillsRef.current = []
                  setStillsGone(true)
                }
              }}
            >
              {Array.from({ length: SHOTS }, (_, i) =>
                still && i !== SHOTS - 1 ? null : (
                  <picture key={i}>
                    <source media="(min-width: 701px)" srcSet={filmStill("wide", i)} />
                    <img
                      ref={(el) => {
                        stillsRef.current[i] = still ? null : el
                      }}
                      src={filmStill("phone", i)}
                      alt=""
                      decoding="async"
                      style={{ opacity: still || i === 0 ? 1 : 0 }}
                      onLoad={i === (still ? SHOTS - 1 : 0) ? () => setStillShown(true) : undefined}
                    />
                  </picture>
                ),
              )}
            </div>
          )}
          <p className="film-status" data-hidden={status === "ready" || stillShown ? "" : undefined}>
            {status === "error" ? pour.error : pour.loading}
          </p>
          <p ref={stickerRef} className="film-sticker">
            {pour.sticker.slice(0, stickerSplit)}
            <br />
            {pour.sticker.slice(stickerSplit + 1)}
          </p>
        </div>

        <header ref={introRef} className="film-intro">
          <Label className="text-cream/70">{ourCorner.label}</Label>
          <h2 id="corner-title" className="film-title">
            {ourCorner.title}
          </h2>
          <p className="film-sub">{ourCorner.subline}</p>
        </header>

        <ol className="film-chapters">
          {steps.map((step, i) => (
            <li
              key={step.title}
              ref={(el) => {
                chapRefs.current[i] = el
              }}
              className="film-chap"
            >
              <span className="film-chap__n">
                {pad(i + 1)} / {pad(COUNT)}
              </span>
              <h3 className="film-chap__title">{step.title}</h3>
              <p className="film-chap__line">{step.line}</p>
            </li>
          ))}
        </ol>

        <div className="film-prog" aria-hidden="true">
          {steps.map((step, i) => (
            <div
              key={step.title}
              ref={(el) => {
                progRefs.current[i] = el
              }}
              className="film-prog__item"
            >
              <span>
                {pad(i + 1)} {step.title}
              </span>
              <i>
                <b
                  ref={(el) => {
                    fillRefs.current[i] = el
                  }}
                />
              </i>
            </div>
          ))}
        </div>

        <p ref={hintRef} aria-hidden="true" className="film-hint">
          {pour.scrollHint}
        </p>

        {/* jumps (under the cream curtain) past the film, to the visit section; shown while pinned */}
        <a href={`#${ourCorner.skipToId}`} className="film-skip">
          {pour.skip}
        </a>
      </div>
    </div>
  )
}
