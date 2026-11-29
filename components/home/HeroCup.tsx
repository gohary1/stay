"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { hero } from "@/content/home"
import { heroCupLook, heroTuningDefaults, type CupLook } from "./hero-tuning"

// three.js only runs in the browser — load it after the page, so the headline shows instantly
const StayCup = dynamic(() => import("@/components/three/StayCup"), { ssr: false })

// DEV ONLY: the hero tuning panel (/?tune). In a production build this is `null`
// and the import is dropped, so the panel's code never ships.
const TunePanel =
  process.env.NODE_ENV === "development" ? dynamic(() => import("./dev/TunePanel"), { ssr: false }) : null
const noSubscribe = () => () => {}
const hasTuneParam = () => new URLSearchParams(window.location.search).has("tune")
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
 * Only transform + opacity move. Reduced motion: a plain fade in place.
 * The iPhone "tap to tilt" button is hidden on mouse devices: newer desktop Chrome also reports
 * DeviceOrientationEvent.requestPermission, so the scene asks for it there too, where there's nothing to tilt.
 */
export function HeroCup() {
  const { model, sticker } = hero
  // cup look (components/home/hero-tuning.ts), chosen by screen width; the dev panel can override it
  const loadLook = useSyncExternalStore(noSubscribe, cupLookAtLoad, () => "")
  const [override, setOverride] = useState<CupLook | null>(null)
  const cup: CupLook | null = override ?? (loadLook ? (JSON.parse(loadLook) as CupLook) : null)
  const tuning = useSyncExternalStore(noSubscribe, () => !!TunePanel && hasTuneParam(), () => false)
  const [ready, setReady] = useState(false)
  const [shown, setShown] = useState(false)
  const canvas = useRef<HTMLDivElement>(null)
  const flown = useRef(false)

  useEffect(() => {
    if (!ready || flown.current) return
    const root = document.documentElement

    const start = () => {
      const el = canvas.current
      if (!el || flown.current) return
      flown.current = true
      setShown(true)

      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease-out" })
        return
      }

      // where the cup rests now, and where the flight starts (bottom middle of what's visible of the hero)
      const r = el.getBoundingClientRect()
      const heroBox = el.closest(".hero")?.getBoundingClientRect()
      const vw = window.innerWidth
      const bottom = Math.min(window.innerHeight, heroBox?.bottom ?? window.innerHeight)
      // hero scrolled away (reload halfway down the page): no flight, just be there
      if (r.bottom < 0 || r.top > window.innerHeight || bottom < r.height * 0.5) return

      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const h = r.height
      const big = Math.min(1.5, Math.max(1.15, (window.innerHeight * 0.8) / h)) // biggest it gets, kept on screen
      const small = 0.4
      // the cup sits in the top ~3/4 of its drawing area, so let the empty bottom hang just below the edge
      const at = (scale: number) => `${vw / 2 - cx}px, ${bottom - h * scale * 0.42 - cy}px`

      el.style.pointerEvents = "none" // no dragging mid-air
      const anim = el.animate(
        [
          { offset: 0, opacity: 0, transform: `translate(${at(small)}) scale(${small})`, easing: "ease-out" },
          { offset: 0.1, opacity: 1, transform: `translate(${at(small * 1.3)}) scale(${small * 1.3})`, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { offset: 0.42, opacity: 1, transform: `translate(${at(big)}) scale(${big})`, easing: "ease-in-out" },
          { offset: 0.5, opacity: 1, transform: `translate(${at(big)}) scale(${big * 0.98})`, easing: "cubic-bezier(0.55, 0, 0.2, 1)" },
          { offset: 1, opacity: 1, transform: "translate(0px, 0px) scale(1)" },
        ],
        { duration: 2400 },
      )
      anim.onfinish = anim.oncancel = () => {
        el.style.pointerEvents = ""
      }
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
  }, [ready])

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

      {TunePanel && tuning && <TunePanel onCupChange={setOverride} />}
    </div>
  )
}
