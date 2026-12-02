"use client"

import { useLenis } from "lenis/react"
import { useCallback, useEffect, useRef, type CSSProperties } from "react"
import { pageSections } from "@/content/home"
import { jumpPlan, jumpToSection } from "@/components/home/film-scroll"
import { scrollProgressCssVars, scrollProgressDefaults } from "./scroll-progress"

// DEV ONLY: the "scroll progress" group for the tuning panel (?tune=progress). Dropped from production builds.
const loadTune = process.env.NODE_ENV === "development" ? () => import("./dev/scroll-progress-tune") : null

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const docTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY

type Mark = { el: HTMLElement; top: boolean; at: number }

/**
 * The scroll progress line on the right edge of the homepage (settings: scroll-progress.ts, dev: ?tune=progress).
 *
 * - The fill grows from the top with the page's scroll progress, read from Lenis (the site's smooth scroll) on
 *   every scroll frame, so it moves exactly with the page, also while the v60 film is pinned (the page keeps
 *   scrolling underneath it). Transform only (scaleY).
 * - Desktop (1024px and up): a tick per section (`pageSections` in content/home.ts), placed where a jump to that
 *   section lands. They're real buttons in a <nav>: hover / keyboard focus shows the name, a click goes there with
 *   the same rules as the nav links (film-scroll.ts jumpToSection: curtain past the film, Lenis glide otherwise).
 *   Positions are measured from the real sections, again whenever the page changes size (fonts, images, resize).
 * - Phones / tablets: only the hair-thin line, nothing to touch (pointer-events: none).
 * - On dark bands (anything marked data-tone="dark": the "why stay" band, the v60 band, the footer) the whole line
 *   turns cream, decided by where the line's middle is. One look, two colours, nothing in between.
 * - Hidden while the preloader shows (html.preloader-wait), fades in after.
 * Styles: the "scroll progress" block in app/globals.css.
 */
export function ScrollProgress() {
  const rootRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)
  const tickRefs = useRef<(HTMLButtonElement | null)[]>([])
  const marks = useRef<Mark[]>([])
  const dark = useRef<{ top: number; bottom: number }[]>([])
  const shown = useRef({ p: NaN, tone: "", active: -2 })

  /** draws the line for this scroll position (scroll and limit in px, as Lenis has them) */
  const draw = useCallback((scroll: number, limit: number) => {
    const root = rootRef.current
    if (!root) return
    const p = limit > 0 ? clamp01(scroll / limit) : 0
    const s = shown.current
    if (p !== s.p) {
      s.p = p
      if (fillRef.current) fillRef.current.style.transform = `scaleY(${p.toFixed(4)})`
    }
    // light or dark: whatever is under the middle of the line (it's centred on the screen)
    const mid = scroll + window.innerHeight / 2
    const tone = dark.current.some((r) => mid >= r.top && mid < r.bottom) ? "dark" : "light"
    if (tone !== s.tone) {
      s.tone = tone
      root.dataset.shade = tone
    }
    // the section you're in: the last tick you've passed
    let active = -1
    marks.current.forEach((m, i) => {
      if (p >= m.at - 0.002) active = i
    })
    if (active !== s.active) {
      s.active = active
      tickRefs.current.forEach((b, i) => {
        if (!b) return
        if (i === active) b.setAttribute("aria-current", "location")
        else b.removeAttribute("aria-current")
      })
    }
  }, [])

  // Lenis calls this on every scroll frame, with its own (smoothed) position: the line never lags the page
  const lenis = useLenis((l) => draw(l.scroll, l.limit))

  const now = useCallback(() => {
    const limit = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    return lenis ? [lenis.scroll, lenis.limit] : [window.scrollY, limit]
  }, [lenis])

  /** where the ticks and the dark bands are, from the real page */
  const measure = useCallback(() => {
    const limit = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    marks.current = []
    pageSections.sections.forEach((sec, i) => {
      const el = document.querySelector<HTMLElement>(sec.target)
      const tick = tickRefs.current[i]
      if (!el || !tick) {
        if (tick) tick.hidden = true
        return
      }
      const at = clamp01(jumpPlan(el, !!sec.top).y / limit)
      marks.current[i] = { el, top: !!sec.top, at }
      tick.hidden = false
      tick.style.top = `${(at * 100).toFixed(3)}%`
    })
    dark.current = [...document.querySelectorAll<HTMLElement>("[data-tone='dark']")].map((el) => {
      const top = docTop(el)
      return { top, bottom: top + el.offsetHeight }
    })
    shown.current = { p: NaN, tone: "", active: -2 }
    const [scroll, lim] = now()
    draw(scroll, lim)
  }, [draw, now])

  useEffect(() => {
    measure()
    // the page changes height as fonts, images and the 3D load: measure again (once per frame at most)
    let raf = 0
    const again = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }
    const ro = new ResizeObserver(again)
    ro.observe(document.body)
    window.addEventListener("resize", again)
    window.addEventListener("load", again)
    document.fonts?.ready.then(again)
    // without Lenis (it's always there on this site, but just in case): the browser's own scroll
    const onScroll = () => draw(window.scrollY, Math.max(0, document.documentElement.scrollHeight - window.innerHeight))
    if (!lenis) window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener("resize", again)
      window.removeEventListener("load", again)
      window.removeEventListener("scroll", onScroll)
    }
  }, [measure, draw, lenis])

  // dev + ?tune=progress: let the panel drive the look
  useEffect(() => {
    if (!loadTune || !new URLSearchParams(window.location.search).has("tune")) return
    let off: (() => void) | undefined
    let gone = false
    loadTune().then((m) => {
      if (gone) return
      off = m.registerScrollProgressTuning((t) => {
        const root = rootRef.current
        if (!root) return
        for (const [k, v] of Object.entries(scrollProgressCssVars(t))) root.style.setProperty(k, v)
        root.toggleAttribute("data-no-phone", !t.showOnPhone)
        requestAnimationFrame(measure)
      })
    })
    return () => {
      gone = true
      off?.()
    }
  }, [measure])

  /** a tick was pressed: go there like a nav link, and put the section in the URL like one (no id: no #name) */
  const go = (i: number) => {
    const m = marks.current[i]
    if (!m) return
    if (m.el.id && !m.top) {
      if (window.location.hash !== `#${m.el.id}`) history.pushState(history.state, "", `#${m.el.id}`)
    } else history.replaceState(history.state, "", window.location.pathname + window.location.search) // no #name: drop the old one
    jumpToSection(m.el, { toTop: m.top })
  }

  return (
    <div
      ref={rootRef}
      className="scroll-progress"
      data-shade="light"
      data-no-phone={!scrollProgressDefaults.showOnPhone || undefined}
      style={scrollProgressCssVars(scrollProgressDefaults) as CSSProperties}
    >
      <span className="scroll-progress__line" aria-hidden="true">
        <span ref={fillRef} className="scroll-progress__fill" />
      </span>
      <nav aria-label={pageSections.label} className="scroll-progress__nav">
        <ul>
          {pageSections.sections.map((sec, i) => (
            <li key={sec.target}>
              <button
                ref={(el) => {
                  tickRefs.current[i] = el
                }}
                type="button"
                className="scroll-progress__tick"
                hidden // until measured (a tick sits where its section is)
                onClick={() => go(i)}
              >
                <span className="scroll-progress__label">{sec.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
