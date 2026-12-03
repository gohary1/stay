"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { hero } from "@/content/home"
import { heroCupLook, heroTuningDefaults, type CupLook } from "./hero-tuning"
import { cupEntranceAt, cupEntranceDefaults, playCupEntrance, type CupEntranceTuning } from "./cup-entrance"
import { cupNudgeCss, cupNudgeCssVars, cupNudgeDefaults, startCupNudge, type CupNudge, type NudgeController } from "./cup-nudge"
import { heroBubbleDefaults, startHeroBubble, type BubbleController, type HeroBubble } from "./hero-bubble"
import { wants3D } from "@/components/three/device-gate"
import { markCupLive, markCupLoading, resetCupLive } from "./hero-cup-signal"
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
const loadNudgeTune = process.env.NODE_ENV === "development" ? () => import("./dev/cup-nudge-tune") : null
const loadBubbleTune = process.env.NODE_ENV === "development" ? () => import("./dev/hero-bubble-tune") : null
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
 * Idle nudge (components/home/cup-nudge.ts, dev: ?tune=nudge): once the live cup is up and nobody has touched it
 * for a moment, it turns a little and eases back while a ↻ arrow fades in beside it, a few times at most.
 * A drag pauses it: once let go and back upright, it waits again and starts over. It waits until the thought bubble below has fully appeared.
 *
 * Thought bubble "one more? we won't tell." (components/home/hero-bubble.ts, dev: ?tune=bubble): pops in, piece by
 * piece, shortly after the entrance has landed, floats gently, pops away while the cup is dragged and back in
 * once it's let go and upright again.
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
  // bumps each time a (new) live cup is ready: if the scene is ever rebuilt (dev: the cup file changes, or the
  // tune panel changes the cup's look), the nudge restarts on the new cup instead of driving the old one
  const [appKey, setAppKey] = useState(0)
  const [shown, setShown] = useState(false)
  const canvas = useRef<HTMLDivElement>(null)
  const stillImg = useRef<HTMLImageElement>(null)
  const flown = useRef(false)
  // the entrance's numbers per screen size + playback speed (the dev panel can change both, then replay)
  const entrance = useRef<CupEntranceTuning>(cupEntranceDefaults)
  const rate = useRef(1)
  // ends the "let the cup out over the next section" moment once the flight has landed
  const flightTimer = useRef(0)
  // the idle nudge: its numbers (the dev panel can change them), the ↻ arrow, and what runs it
  const nudgeTuning = useRef<CupNudge>(cupNudgeDefaults)
  const nudgeArrow = useRef<HTMLSpanElement>(null)
  const nudger = useRef<NudgeController | null>(null)
  const cupBox = useRef<HTMLDivElement>(null)
  // the thought bubble: its numbers (the dev panel can change them), its wrapper, and what runs it
  const bubbleTuning = useRef<HeroBubble>(heroBubbleDefaults)
  const bubbleBox = useRef<HTMLDivElement>(null)
  const bubble = useRef<BubbleController | null>(null)
  const stillOnly = useRef(false)
  useEffect(() => {
    stillOnly.current = mode === "still"
  }, [mode])

  // the bubble's controller (first, so the entrance below can tell it when the cup has landed)
  useEffect(() => {
    const el = bubbleBox.current
    if (!el) return
    // after a drag it comes back once the cup is upright again (within ~2°)
    const upright = () => {
      const q = liveApp.current?.state.q
      return !q || 2 * Math.acos(Math.min(1, Math.abs(q.w))) < 0.035
    }
    const ctl = startHeroBubble(el, () => bubbleTuning.current, upright)
    bubble.current = ctl
    return () => {
      ctl.stop()
      bubble.current = null
    }
  }, [])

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
      bubble.current?.introDone(400, stillOnly.current)
      return
    }
    const anims = playCupEntrance(el, cupEntranceAt(entrance.current, window.innerWidth), rate.current)
    // the flight (and fade), slowed by the dev panel's rate, plus the little squash after landing (320 ms)
    const flight = Math.max(0, ...(anims ?? []).map((a) => (Number(a.effect?.getComputedTiming().endTime) || 0) / (a.playbackRate || 1)))
    const total = flight ? flight + 320 / rate.current : 0
    boost(total)
    // the thought bubble pops in shortly after the cup has landed
    bubble.current?.introDone(total, stillOnly.current)
    // while it flies, the hero lets the cup out past its bottom edge and draws over the "why stay" band below
    // (globals.css: .hero[data-cup-flight])
    const heroEl = el.closest<HTMLElement>(".hero")
    window.clearTimeout(flightTimer.current)
    if (heroEl && total) {
      heroEl.dataset.cupFlight = ""
      flightTimer.current = window.setTimeout(() => delete heroEl.dataset.cupFlight, total + 50)
    }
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

  // leaving the homepage: the next visit's cup has to come up again before the film's work starts
  useEffect(() => resetCupLive, [])

  // the idle nudge: starts once the live cup is on screen (never on the still)
  useEffect(() => {
    const app = liveApp.current
    const box = cupBox.current
    const arrow = nudgeArrow.current
    if (!live || !app || !box || !arrow) return
    // its first wait starts once the thought bubble has fully appeared, so the two never move at the same time
    const after = (cb: () => void) => bubble.current?.onSettled(cb) ?? (cb(), () => {})
    const ctl = startCupNudge(app, box, arrow, () => nudgeTuning.current, after)
    nudger.current = ctl
    return () => {
      ctl.stop()
      nudger.current = null
    }
  }, [live, appKey])

  // dev + ?tune=nudge: the nudge's group in the tuning panel
  useEffect(() => {
    if (!loadNudgeTune || !new URLSearchParams(window.location.search).has("tune")) return
    let off: (() => void) | undefined
    let gone = false
    loadNudgeTune().then((m) => {
      if (gone) return
      off = m.registerNudgeTuning({
        set: (t) => {
          nudgeTuning.current = t
          nudger.current?.retune()
          for (const [k, v] of Object.entries(cupNudgeCssVars(t))) cupBox.current?.style.setProperty(k, v)
        },
        replay: () => nudger.current?.replay(),
      })
    })
    return () => {
      gone = true
      off?.()
    }
  }, [])

  // dev + ?tune=bubble: the thought bubble's group in the tuning panel
  useEffect(() => {
    if (!loadBubbleTune || !new URLSearchParams(window.location.search).has("tune")) return
    let off: (() => void) | undefined
    let gone = false
    loadBubbleTune().then((m) => {
      if (gone) return
      off = m.registerBubbleTuning({
        set: (t) => {
          bubbleTuning.current = t
          bubble.current?.refreshFloat()
        },
        replay: () => bubble.current?.replay(),
      })
    })
    return () => {
      gone = true
      off?.()
    }
  }, [])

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
      markCupLoading() // the v60 film holds its download until the cup is up (V60Film.tsx)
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
      if (root.classList.contains("preloader-late")) {
        bubble.current?.introDone(0, stillOnly.current)
        return
      }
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
    <div
      ref={cupBox}
      className="hero-cup"
      data-anim="hero-cup"
      data-still-only={mode === "still" || undefined}
    >
      {/* arrow / caption / sticker numbers per screen size (cup-nudge.ts) */}
      <style dangerouslySetInnerHTML={{ __html: cupNudgeCss() }} />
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
              setAppKey((k) => k + 1)
              // fade in once the first frame is on screen (two frames later)
              requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                  setLive(true)
                  markCupLive() // the v60 film waits for this before its own heavy work (V60Film.tsx)
                }),
              )
            }}
            onDrag={() => {
              // a real drag: the nudge pauses until the cup is let go and back upright, then starts over
              nudger.current?.dragged()
              bubble.current?.dragged() // the thought bubble pops away until it's let go (unless its toggle is off)
            }}
          />
          </div>
        )}
      </div>

      {/* the idle nudge's ↻ arrow (shown by cup-nudge.ts only while the live cup nudges) */}
      <span ref={nudgeArrow} aria-hidden="true" className="hero-nudge">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
      </span>

      {debug && <CupDebug app={liveApp} mode={mode} />}

      {/* the cup's thought bubble: two little circles trailing off the big bubble towards the cup. Hidden until
          hero-bubble.ts pops it in. Screen readers get the words once, as one phrase (the split words are hidden). */}
      <div ref={bubbleBox} className="hero-bubble" data-anim="hero-sticker">
        <p className="hero-bubble__big">
          <span className="sr-only">{sticker}</span>
          <span aria-hidden="true">
            {sticker.split(" ").map((w, i) => (
              <span key={i}>
                {i > 0 && " "}
                <span className="hero-bubble__word">{w}</span>
              </span>
            ))}
          </span>
        </p>
        <span aria-hidden="true" className="hero-bubble__dot hero-bubble__dot--m" />
        <span aria-hidden="true" className="hero-bubble__dot hero-bubble__dot--s" />
      </div>

      <p aria-hidden="true" className="hero-caption">
        <svg viewBox="0 0 28 22" className="hero-caption__icon" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <path d="M25 19c-6 .8-13-1.6-16.5-7.8C7 8.6 6.6 6 6.8 3" />
          <path d="M3 6.4 6.8 2.6l3.7 4" />
        </svg>
        {model.hint}
      </p>
    </div>
  )
}
