import { preloaderEngine, preloaderHead } from "./preloader-engine"
import { PRELOADER_DEADLINE, PRELOADER_KEY, PRELOADER_SITE_ID, preloaderDefaults, preloaderOptions } from "./preloader-timing"
import { PreloaderDevTune } from "./PreloaderDevTune"

/**
 * The stay. preloader: roast screen, the letters drop in and hop, the dot lands, the curtain lifts.
 *
 * The markup is server-rendered, so it's there on the very first paint. The motion is run by a
 * small inline script right after it (components/layout/preloader-engine.ts), not by React, so it
 * starts before the site's JS has downloaded. That's what keeps it under 3 s on a slow connection.
 * Plays on every full page load: the full version the first time in a browser, then a quicker one
 * (localStorage "stay-preloaded"); see PreloaderHeadScript. Client-side page changes never show it.
 * Styles: the "preloader" block in app/globals.css. Quotes: content/preloader.ts.
 * Timing: preloaderDefaults in components/layout/preloader-timing.ts (dev: /?tune=preloader).
 *
 * suppressHydrationWarning: the inline script adds classes and the quote text before React
 * hydrates, on purpose. React leaves them alone.
 */

export { PRELOADER_KEY }
const SITE_ID = PRELOADER_SITE_ID

const options = preloaderOptions(preloaderDefaults)

const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c")
const headScript = `(${preloaderHead.toString()})(${json(PRELOADER_KEY)}, ${PRELOADER_DEADLINE})`
const engineScript = `(${preloaderEngine.toString()})(${json(options)})`

/** Goes in <head>: decides before the first paint whether the overlay shows at all. */
export function PreloaderHeadScript() {
  return <script dangerouslySetInnerHTML={{ __html: headScript }} />
}

/** Wraps the whole site, so the preloader can make it inert while it's covering it. */
export function PreloaderSite({ children }: { children: React.ReactNode }) {
  return (
    <div id={SITE_ID} suppressHydrationWarning>
      {children}
    </div>
  )
}

// letter images: natural size 320px tall
const letters = [
  { src: "s", w: 191 },
  { src: "t", w: 198 },
  { src: "a", w: 250 },
  { src: "y", w: 208 },
  { src: "dot", w: 53 },
]

export function Preloader() {
  return (
    <>
      <div id={options.id} className="preloader" role="status" aria-live="polite" data-lenis-prevent suppressHydrationWarning>
        <div className="preloader__bg" aria-hidden="true" />
        <div className="preloader__edge" aria-hidden="true" />
        <span className="sr-only">loading stay.</span>
        <div className="preloader__word" aria-hidden="true">
          {letters.map((l) => (
            <span key={l.src} className={l.src === "dot" ? "preloader__L preloader__L--dot" : "preloader__L"}>
              <span className="preloader__h">
                {/* eslint-disable-next-line @next/next/no-img-element -- plain img so it's ready instantly */}
                <img src={`/images/brand/preloader/${l.src}.webp`} alt="" width={l.w} height={320} fetchPriority="high" draggable={false} />
              </span>
            </span>
          ))}
        </div>
        {/* the quote text is filled in by the inline script (random pick) */}
        <p className="preloader__quote" dangerouslySetInnerHTML={{ __html: "" }} suppressHydrationWarning />
        <div className="preloader__bar" aria-hidden="true">
          <span />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: engineScript }} />
      {/* dev only: the "preloader" group of the tuning panel (renders nothing) */}
      <PreloaderDevTune />
    </>
  )
}
