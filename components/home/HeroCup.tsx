"use client"

import dynamic from "next/dynamic"
import { useState } from "react"
import { hero } from "@/content/home"

// three.js only runs in the browser — load it after the page, so the headline shows instantly
const StayCup = dynamic(() => import("@/components/three/StayCup"), { ssr: false })

/**
 * The 3D stay. cup, standing in front of the hero headline.
 * All cup behaviour (drag, sloshing coffee, phone tilt, swipe-vs-scroll) lives in
 * components/three/stay-cup-scene.js — don't add controls, lights or touch-action around it.
 * The box (.hero-cup) has its final size from the first paint, so nothing shifts when the cup arrives;
 * the cup itself fades + scales in once StayCup says it has loaded (onReady), and not before the
 * preloader has lifted (html.preloader-wait in globals.css holds it back).
 * The iPhone "tap to tilt" button is hidden on mouse devices: newer desktop Chrome also reports
 * DeviceOrientationEvent.requestPermission, so the scene asks for it there too, where there's nothing to tilt.
 */
export function HeroCup() {
  const { model, sticker } = hero
  const [ready, setReady] = useState(false)

  return (
    <div className="hero-cup" data-anim="hero-cup">
      <span className="sr-only">{model.alt}</span>

      <div className="hero-cup__canvas" data-ready={ready || undefined}>
        <StayCup
          src={model.src}
          background={null}
          coffeeBrightness={1.25}
          exposure={1.15}
          onReady={() => {
            setReady(true)
            // tells the preloader the cup is in (components/layout/preloader-engine.ts)
            window.dispatchEvent(new Event("stay:cup-ready"))
          }}
          tiltButtonClassName="absolute bottom-1 left-1/2 inline-flex min-h-10 -translate-x-1/2 cursor-pointer items-center whitespace-nowrap rounded-full border-[1.5px] border-roast bg-cream px-4 font-sans text-[13px] font-bold leading-none text-roast transition-colors hover:bg-roast hover:text-cream pointer-fine:hidden"
        />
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
