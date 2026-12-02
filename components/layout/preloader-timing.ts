import { preloader } from "@/content/preloader"
import { easings, type EasingName } from "@/lib/easing"
import type { PreloaderMotion, PreloaderOptions } from "./preloader-engine"

/**
 * The preloader's timing numbers, all in one place (seconds, or % of the letter height).
 * Production reads these as they are. In development /?tune=preloader shows sliders for them, and
 * its "copy values" gives JSON with exactly these keys, ready to paste back here.
 * "original" easings are the curves the preloader was designed with; the others are the site presets
 * (lib/easing.ts).
 */
export type PreloaderEasing = "original" | EasingName

export type PreloaderTiming = {
  // letters arriving
  letterDrop: number
  letterStagger: number
  /** % of the letter height they fall from */
  dropDistance: number
  /** % they flatten when they land */
  letterSquash: number
  letterEasing: PreloaderEasing
  // waiting hops (CSS animation)
  /** % of the letter height */
  hopHeight: number
  /** one full hop cycle */
  hopSpeed: number
  hopStagger: number
  // the dot and the exit
  /** % of the letter height the dot falls from */
  dotDropHeight: number
  /** 0, 1 or 2 */
  dotBounces: number
  dotDuration: number
  /** % the whole word squishes after the dot lands */
  wordSquish: number
  curtainDuration: number
  /** vh: how deep the curtain's curved bottom edge is */
  curtainDepth: number
  curtainEasing: PreloaderEasing
  // timing rules (first visit)
  /** never shorter than this, so the letters get to land */
  minShow: number
  /** stop waiting for fonts / images here (from when the preloader starts); the hard 3 s limit is PRELOADER_DEADLINE */
  readyCap: number
  quoteDelay: number
  // repeat visits (files cached): same motion, quicker
  fastMinShow: number
  fastReadyCap: number
  /** 0.6 = everything plays in 60% of the time */
  fastSpeed: number
}

export const preloaderDefaults: PreloaderTiming = {
  letterDrop: 1,
  letterStagger: 0.24,
  dropDistance: 119,
  letterSquash: 25,
  letterEasing: "original",
  hopHeight: 30,
  hopSpeed: 0.6,
  hopStagger: 0.3,
  dotDropHeight: 400,
  dotBounces: 2,
  dotDuration: 0.9,
  wordSquish: 15,
  curtainDuration: 0.65,
  curtainDepth: 14,
  curtainEasing: "original",
  minShow: 0.95, // letters land at ~1.8 s; the hard 3 s limit still squeezes the show if needed
  readyCap: 1.95, // worst case is longer than the 3 s limit, so the engine squeezes it
  quoteDelay: 0,
  fastMinShow: 0.6,
  fastReadyCap: 0.9,
  fastSpeed: 0.6,
}

/** HARD limit, ms after the page was opened: the curtain is fully up by then, whatever is still loading.
 *  The engine squeezes the show to fit when it starts late (slow connection) and books a backstop lift. */
export const PRELOADER_DEADLINE = 3000

export const PRELOADER_ID = "stay-preloader"
export const PRELOADER_SITE_ID = "stay-site"
/** localStorage: set once the full preloader has played in this browser (later loads get the quick one) */
export const PRELOADER_KEY = "stay-preloaded"
/** dev only: the tuned timing, already converted for the engine, so a refresh with ?tune plays it */
export const PRELOADER_DEV_KEY = "stay:preloader-engine-dev"

const ms = (s: number) => Math.round(s * 1000)
const ease = (name: PreloaderEasing, original: string) => (name === "original" ? original : easings[name])

/** turns the timing (seconds, preset names) into what the inline engine needs (ms, curves) */
export function preloaderMotion(t: PreloaderTiming): PreloaderMotion {
  return {
    letterDrop: ms(t.letterDrop),
    letterStagger: ms(t.letterStagger),
    dropDistance: t.dropDistance,
    letterSquash: t.letterSquash,
    letterEasing: ease(t.letterEasing, "cubic-bezier(.33,.75,.4,1)"),
    hopHeight: t.hopHeight,
    hopSpeed: ms(t.hopSpeed),
    hopStagger: ms(t.hopStagger),
    dotDropHeight: t.dotDropHeight,
    dotBounces: t.dotBounces,
    dotDuration: ms(t.dotDuration),
    wordSquish: t.wordSquish,
    curtainDuration: ms(t.curtainDuration),
    curtainDepth: t.curtainDepth,
    curtainEasing: ease(t.curtainEasing, "cubic-bezier(.76,0,.24,1)"),
    quoteDelay: ms(t.quoteDelay),
  }
}

/** everything the inline engine gets (Preloader.tsx; the dev panel's replay uses it too) */
export function preloaderOptions(t: PreloaderTiming, test?: PreloaderOptions["test"]): PreloaderOptions {
  return {
    id: PRELOADER_ID,
    siteId: PRELOADER_SITE_ID,
    key: PRELOADER_KEY,
    minShow: ms(t.minShow),
    readyCap: ms(t.readyCap),
    deadline: PRELOADER_DEADLINE,
    fast: { minShow: ms(t.fastMinShow), readyCap: ms(t.fastReadyCap), speed: t.fastSpeed },
    m: preloaderMotion(t),
    quotes: preloader.quotes,
    log: process.env.NODE_ENV !== "production",
    ...(process.env.NODE_ENV === "development" ? { dev: PRELOADER_DEV_KEY } : {}),
    ...(test ? { test } : {}),
  }
}
