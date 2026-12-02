"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { hero } from "@/content/home"
import { heroCupLook, heroTuningDefaults, type CupLook } from "./hero-tuning"
import { cupEntranceAt, cupEntranceDefaults, playCupEntrance, type CupEntranceTuning } from "./cup-entrance"
import { wants3D } from "@/components/three/device-gate"
import { cupStillSets, cupStillSrcSet, cupStillUrl } from "./cup-stills"
import type { App } from "@/components/three/StayCup"

// three.js only runs in the browser — load it after the page, so the headline shows instantly
// (through components/three/scenes.ts, which the V60 film shares: one copy of three.js for both)
const StayCup = dynamic(() => import("@/components/three/scenes").then((m) => m.StayCup), { ssr: false })

// ?debug=1 only: the corner label (still / 3D, pixel ratio, fps). Loaded only then, so it never ships to visitors' screens
const CupDebug = dynamic(() => import("./CupDebug").then((m) => m.CupDebug), { ssr: false })
const debugOn = () => new URLSearchParams(window.location.search).get("debug") === "1"

// DEV ONLY: the hero's groups for the shared tuning panel (/?tune, see components/dev/DevTune.tsx).
// In a production build this is `null` and the import is dropped, so none of it ships.
const loadHeroTune = process.env.NODE_ENV === "development" ? () => import("./dev/hero-tune") : null
const noSubscribe = () => () => {}
// the cup's look for this screen width, picked once when the page loads ("" on the server)
const cupLookAtLoad = () => JSON.stringify(heroCupLook(heroTuningDefaults, window.innerWidth))

/** "3d-now" (desktop: as soon as the preloader has lifted), "3d-later" (capable touch device: after the page
 *  has loaded, on the first scroll / touch or ~3 s of quiet), "still" (still only); "" on the server */
const cupModeAtLoad = () => (!wants3D() ? "still" : matchMedia("(pointer: coarse)").matches ? "3d-later" : "3d-now")

/** the still images: rendered from the 3D scene by scripts/render-cup-still.mjs, one size per ~8% step, each as
 *  sharp as the live cup draws at that size (components/home/cup-stills.ts; Hero.tsx preloads the same pick) */
const stillSets = cupStillSets(heroTuningDefaults)
const phoneStills = stillSets.find((s) => s.media === null)!

/**
 * The stay. cup, standing in front of the hero headline: a still image first, then the live 3D cup.
 *
 * Still first: a picture of the cup's first 3D frame (scripts/render-cup-still.mjs) is in the page's HTML,
 * so it shows straight away and the entrance plays with it. The live cup then loads (desktop: as soon as the
 * preloader has lifted; phones / tablets: after the page has loaded, on the first scroll / touch or ~3 s of
 * quiet, and only on capable devices,
 * see components/three/device-gate.ts) and, once it has
 * drawn its first frame, fades in on top of the still over 0.4 s (same box, same framing, so nothing moves);
 * then the still is hidden. Devices that don't get the 3D keep the still.
 * All cup behaviour (drag, sloshing coffee, phone tilt, swipe-vs-scroll) lives in
 * components/three/stay-cup-scene.js — don't add controls, lights or touch-action around it.
 * The box (.hero-cup) has its final size from the first paint, so nothing shifts when the cup arrives.
 *
 * Entrance ("the flight"): once the still image is decoded and the preloader has lifted
 * (html.preloader-wait is gone), the drawing area starts small at the bottom middle of the screen,
 * grows, then glides up into its place in the box while shrinking back to its normal size.
 * All its numbers live in components/home/cup-entrance.ts (playCupEntrance).
 * Only transform + opacity of the box move, never the 3D scene. Reduced motion: a plain fade in place.
 * Phone tilt never asks for permission (stay-cup-scene.js): no "tap to tilt" button, no pop-up.
 *
 * The "drag to turn me." hint (a little pill with a hand swaying under a turn arrow) shows once the live cup
 * can be dragged, and fades away after the visitor has dragged it once. Decorative: aria-hidden, no clicks.
 */
export function HeroCup() {
  const { model, sticker } = hero
  // cup look (components/home/hero-tuning.ts), chosen by screen width; the dev panel can override it
  const loadLook = useSyncExternalStore(noSubscribe, cupLookAtLoad, () => "")
  const [override, setOverride] = useState<CupLook | null>(null)
  const cup: CupLook | null = override ?? (loadLook ? (JSON.parse(loadLook) as CupLook) : null)
  const mode = useSyncExternalStore(noSubscribe, cupModeAtLoad, () => "")
  const debug = useSyncExternalStore(noSubscribe, debugOn, () => false)
  const liveApp = useRef<App | null>(null)
  // the 3D starts once the preloader has lifted (setting it up blocks the page for ~1 s, which would stop the
  // preloader from finishing in time); phones / tablets also wait for the page to finish loading
  const [later, setLater] = useState(false)
  const [stillReady, setStillReady] = useState(false)
  const [live, setLive] = useState(false)
  const [shown, setShown] = useState(false)
  // the visitor has turned the cup once: the "drag to turn me." hint has done its job and fades away
  const [dragged, setDragged] = useState(false)
  const canvas = useRef<HTMLDivElement>(null)
  const stillImg = useRef<HTMLImageElement>(null)
  const flown = useRef(false)
  // the entrance's numbers per screen size + playback speed (the dev panel can change both, then replay)
  const entrance = useRef<CupEntranceTuning>(cupEntranceDefaults)
  const rate = useRef(1)

  /** (re)plays the entrance from the start on the drawing area box */
  const play = useCallback(() => {
    const el = canvas.current
    if (!el) return
    for (const a of el.getAnimations()) a.cancel()
    // the cup draws at full frame rate while its box moves (it drops to 30 fps when idle: stay-cup-scene.js)
    const boost = (ms: number) => window.dispatchEvent(new CustomEvent("stay:cup-boost", { detail: ms + 100 }))
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease-out" })
      boost(400)
      return
    }
    const anims = playCupEntrance(el, cupEntranceAt(entrance.current, window.innerWidth), rate.current)
    // the flight (and fade), slowed by the dev panel's rate, plus the little squash after landing (320 ms)
    const flight = Math.max(0, ...(anims ?? []).map((a) => (Number(a.effect?.getComputedTiming().endTime) || 0) / (a.playbackRate || 1)))
    boost(flight ? flight + 320 / rate.current : 0)
  }, [])

  // dev + ?tune: hand the panel what it needs to drive the cup
  useEffect(() => {
    if (!loadHeroTune || !new URLSearchParams(window.location.search).has("tune")) return
    let off: (() => void) | undefined
    let gone = false
    loadHeroTune().then((m) => {
      if (gone) return
      off = m.registerHeroTuning({
        setCupLook: setOverride,
        setEntrance: (v) => {
          entrance.current = v
        },
        setSlowMotion: (on) => {
          rate.current = on ? 0.25 : 1
        },
        replay: play,
      })
    })
    return () => {
      gone = true
      off?.()
    }
  }, [play])

  // the still is decoded (the preloader also waits for it): the entrance can play with it
  useEffect(() => {
    const img = stillImg.current
    if (!img) return
    let gone = false
    img
      .decode()
      .catch(() => {})
      .then(() => !gone && setStillReady(true))
    return () => {
      gone = true
    }
  }, [])

  // start the 3D. Desktop: as soon as the preloader has lifted. Phones / tablets: after the page has loaded and
  // the preloader has lifted, on whichever comes first:
  //  - the first scroll or touch: setting the cup up holds the page for a moment, so it waits until the
  //    scrolling pauses (300 ms) and doesn't land in the middle of a swipe
  //  - about 3 s of quiet (a 3 s timer, then the browser's next idle moment, at most 2 s later)
  // Either way, only while the hero is on screen (scrolled away: when it comes back).
  useEffect(() => {
    if (mode !== "3d-now" && mode !== "3d-later") return
    const root = document.documentElement
    const off: (() => void)[] = []
    let mo: MutationObserver | null = null
    let started = false
    const go = () => {
      if (started) return
      started = true
      off.forEach((f) => f())
      setLater(true)
    }
    const startOnTouchDevice = () => {
      const box = canvas.current
      let onScreen = true
      let pause = 0
      let wanted = false
      const tryGo = () => wanted && onScreen && go()
      // hero on screen?
      if (box && typeof IntersectionObserver === "function") {
        const io = new IntersectionObserver(([en]) => {
          onScreen = en.isIntersecting
          tryGo()
        })
        io.observe(box)
        off.push(() => io.disconnect())
      }
      // 1) first scroll / touch → once scrolling has paused for 300 ms
      const settle = () => {
        window.clearTimeout(pause)
        pause = window.setTimeout(() => {
          wanted = true
          tryGo()
        }, 300)
      }
      const opts = { passive: true, capture: true } as const
      for (const ev of ["scroll", "touchstart", "touchmove", "wheel"] as const) window.addEventListener(ev, settle, opts)
      off.push(() => {
        for (const ev of ["scroll", "touchstart", "touchmove", "wheel"] as const) window.removeEventListener(ev, settle, opts)
        window.clearTimeout(pause)
      })
      // 2) ~3 s of quiet
      let idle = 0
      const timer = window.setTimeout(() => {
        const ready = () => {
          wanted = true
          tryGo()
        }
        idle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(ready, { timeout: 2000 }) : window.setTimeout(ready, 0)
      }, 3000)
      off.push(() => {
        window.clearTimeout(timer)
        if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle)
        window.clearTimeout(idle)
      })
    }
    const next = () => (mode === "3d-now" ? go() : startOnTouchDevice())
    const afterPreloader = () => {
      if (!root.classList.contains("preloader-wait")) return next()
      mo = new MutationObserver(() => {
        if (root.classList.contains("preloader-wait")) return
        mo?.disconnect()
        next()
      })
      mo.observe(root, { attributes: true, attributeFilter: ["class"] })
    }
    if (mode === "3d-now" || document.readyState === "complete") afterPreloader()
    else window.addEventListener("load", afterPreloader, { once: true })
    return () => {
      window.removeEventListener("load", afterPreloader)
      mo?.disconnect()
      off.forEach((f) => f())
    }
  }, [mode])
  const load3D = later

  // a press on the cup that then moves more than 14px counts as a drag (a tap or a scroll that the browser
  // takes over doesn't). Listens on the box around the 3D canvas: the scene's own pointer events bubble up to it.
  useEffect(() => {
    const el = canvas.current
    if (!live || dragged || !el) return
    let x0 = NaN
    let y0 = NaN
    const down = (e: PointerEvent) => {
      x0 = e.clientX
      y0 = e.clientY
    }
    const move = (e: PointerEvent) => {
      if (!Number.isNaN(x0) && Math.hypot(e.clientX - x0, e.clientY - y0) > 14) setDragged(true)
    }
    const up = () => {
      x0 = NaN
    }
    el.addEventListener("pointerdown", down, { passive: true })
    el.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("pointerup", up, { passive: true })
    window.addEventListener("pointercancel", up, { passive: true })
    return () => {
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
    }
  }, [live, dragged])

  useEffect(() => {
    if (!stillReady || flown.current) return
    const root = document.documentElement

    const start = () => {
      const el = canvas.current
      if (!el || flown.current) return
      flown.current = true
      setShown(true)
      // the preloader's deadline lifted the curtain before this code could run, and already faded the
      // cup in, in place: no flight on top of that
      if (root.classList.contains("preloader-late")) return
      play()
    }

    // wait for the preloader curtain (it removes html.preloader-wait, or its 4 s failsafe does)
    if (!root.classList.contains("preloader-wait")) {
      start()
      return
    }
    const mo = new MutationObserver(() => {
      if (root.classList.contains("preloader-wait")) return
      mo.disconnect()
      start()
    })
    mo.observe(root, { attributes: true, attributeFilter: ["class"] })
    return () => mo.disconnect()
  }, [stillReady, play])

  return (
    <div className="hero-cup" data-anim="hero-cup" data-still-only={mode === "still" || undefined}>
      <span className="sr-only">{model.alt}</span>

      <div ref={canvas} className="hero-cup__canvas" data-shown={shown || undefined} data-live={live || undefined}>
        {/* the still: the 3D cup's first frame, per look (phone + tablet / laptop / big screen, like hero-tuning.ts) */}
        <picture className="hero-cup__still">
          {stillSets
            .filter((s) => s.media)
            .map((s) => (
              <source key={s.look} media={s.media!} srcSet={cupStillSrcSet(s)} sizes={s.sizes} />
            ))}
          {/* decorative (alt=""): the cup's description is the sr-only text above */}
          <img
            ref={stillImg}
            src={cupStillUrl("phone", 560)}
            srcSet={cupStillSrcSet(phoneStills)}
            sizes={phoneStills.sizes}
            width={1080}
            height={1080}
            alt=""
            fetchPriority="high"
            decoding="async"
            draggable={false}
          />
        </picture>

        {cup && load3D && (
          <div className="hero-cup__live">
          <StayCup
            src={model.src}
            background={null}
            coffeeBrightness={cup.coffeeBrightness}
            exposure={cup.exposure}
            iceReaction={cup.iceReaction}
            tiltStrength={cup.tiltStrength}
            autoReturn={cup.autoReturn}
            onReady={(app) => {
              liveApp.current = app
              // fade in once the first frame is on screen (two frames later)
              requestAnimationFrame(() => requestAnimationFrame(() => setLive(true)))
            }}
          />
          </div>
        )}
      </div>

      {debug && <CupDebug app={liveApp} mode={mode} />}

      <p className="hero-sticker" data-anim="hero-sticker">
        {sticker}
      </p>

      {/* the drag hint (styles: .hero-caption / .hero-drag in app/globals.css) */}
      <p aria-hidden="true" className="hero-caption" data-dragged={dragged || undefined}>
        <span className="hero-drag">
          {/* a turn arrow, pointing both ways */}
          <svg viewBox="0 0 32 12" className="hero-drag__arc" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 10Q16 0 28 10" />
            <path d="M8 9.7 4 10l1.06-3.86" />
            <path d="M24 9.7 28 10l-1.06-3.86" />
          </svg>
          {/* a pointing hand that sways left and right under it, like it's turning the cup */}
          <svg viewBox="0 0 24 24" className="hero-drag__hand" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 14a8 8 0 0 1-8 8" />
            <path d="M18 11v-1a2 2 0 0 0-4 0" />
            <path d="M14 10V9a2 2 0 0 0-4 0v1" />
            <path d="M10 9.5V4a2 2 0 0 0-4 0v10" />
            <path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
          </svg>
        </span>
        {model.hint}
      </p>
    </div>
  )
}
