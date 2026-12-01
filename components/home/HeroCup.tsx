"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { hero } from "@/content/home"
import { heroCupLook, heroTuningDefaults, type CupLook } from "./hero-tuning"
import { cupEntranceAt, cupEntranceDefaults, playCupEntrance, type CupEntranceTuning } from "./cup-entrance"

// three.js only runs in the browser — load it after the page, so the headline shows instantly
// (through components/three/scenes.ts, which the V60 film shares: one copy of three.js for both)
const StayCup = dynamic(() => import("@/components/three/scenes").then((m) => m.StayCup), { ssr: false })

// DEV ONLY: the hero's groups for the shared tuning panel (/?tune, see components/dev/DevTune.tsx).
// In a production build this is `null` and the import is dropped, so none of it ships.
const loadHeroTune = process.env.NODE_ENV === "development" ? () => import("./dev/hero-tune") : null
const noSubscribe = () => () => {}
// the cup's look for this screen width, picked once when the page loads ("" on the server)
const cupLookAtLoad = () => JSON.stringify(heroCupLook(heroTuningDefaults, window.innerWidth))

/**
 * The 3D stay. cup, standing in front of the hero headline.
 * All cup behaviour (drag, sloshing coffee, phone tilt, swipe-vs-scroll) lives in
 * components/three/stay-cup-scene.js — don't add controls, lights or touch-action around it.
 * The box (.hero-cup) has its final size from the first paint, so nothing shifts when the cup arrives.
 *
 * Entrance ("the flight"): once the cup has loaded (onReady) and the preloader has lifted
 * (html.preloader-wait is gone), the drawing area starts small at the bottom middle of the screen,
 * grows, then glides up into its place in the box while shrinking back to its normal size.
 * All its numbers live in components/home/cup-entrance.ts (playCupEntrance).
 * Only transform + opacity of the box move, never the 3D scene. Reduced motion: a plain fade in place.
 * The iPhone "tap to tilt" button is hidden on mouse devices: newer desktop Chrome also reports
 * DeviceOrientationEvent.requestPermission, so the scene asks for it there too, where there's nothing to tilt.
 */
export function HeroCup() {
  const { model, sticker } = hero
  // cup look (components/home/hero-tuning.ts), chosen by screen width; the dev panel can override it
  const loadLook = useSyncExternalStore(noSubscribe, cupLookAtLoad, () => "")
  const [override, setOverride] = useState<CupLook | null>(null)
  const cup: CupLook | null = override ?? (loadLook ? (JSON.parse(loadLook) as CupLook) : null)
  const [ready, setReady] = useState(false)
  const [shown, setShown] = useState(false)
  const canvas = useRef<HTMLDivElement>(null)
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

  useEffect(() => {
    if (!ready || flown.current) return
    const root = document.documentElement

    const start = () => {
      const el = canvas.current
      if (!el || flown.current) return
      flown.current = true
      setShown(true)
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
  }, [ready, play])

  return (
    <div className="hero-cup" data-anim="hero-cup">
      <span className="sr-only">{model.alt}</span>

      <div ref={canvas} className="hero-cup__canvas" data-shown={shown || undefined}>
        {cup && (
          <StayCup
            src={model.src}
            background={null}
            coffeeBrightness={cup.coffeeBrightness}
            exposure={cup.exposure}
            iceReaction={cup.iceReaction}
            tiltStrength={cup.tiltStrength}
            autoReturn={cup.autoReturn}
            onReady={() => {
              setReady(true)
              // tells the preloader the cup is in (components/layout/preloader-engine.ts)
              window.dispatchEvent(new Event("stay:cup-ready"))
            }}
            tiltButtonClassName="absolute bottom-1 left-1/2 inline-flex min-h-10 -translate-x-1/2 cursor-pointer items-center whitespace-nowrap rounded-full border-[1.5px] border-roast bg-cream px-4 font-sans text-[13px] font-bold leading-none text-roast transition-colors hover:bg-roast hover:text-cream pointer-fine:hidden"
          />
        )}
      </div>

      <p className="hero-sticker" data-anim="hero-sticker">
        {sticker}
      </p>

      <p aria-hidden="true" className="hero-caption">
        <svg viewBox="0 0 28 22" className="h-[18px] w-[22px]" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <path d="M25 19c-6 .8-13-1.6-16.5-7.8C7 8.6 6.6 6 6.8 3" />
          <path d="M3 6.4 6.8 2.6l3.7 4" />
        </svg>
        {model.hint}
      </p>
    </div>
  )
}
