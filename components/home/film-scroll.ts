/**
 * Jumps past (or into) the v60 film without the visitor seeing it spin through four chapters.
 * - curtainJump: a cream cover fades in, the page jumps instantly, the cover fades out.
 * - scrollPastFilm: the instant jump itself, with the film in "passing" mode (still frame, no text).
 * - installFilmLinks: same-page #links whose path crosses the film use the curtain (V60Film.tsx installs it).
 * - jumpToSection: the same rules for anything else that jumps to a section (the scroll progress buttons).
 * Only link clicks are intercepted — wheel and touch scrolling are never blocked or taken over.
 * Uses Lenis (the site's smooth scroll) when it's there, so Lenis never glides from the old spot afterwards.
 */
import type Lenis from "lenis"
import { easings } from "@/lib/easing"

/** shared with the film loop (V60Film.tsx) */
export const filmScroll = {
  lenis: null as Lenis | null,
  /** jumping past the film: it shows a still frame and hides the chapter texts */
  passing: false,
  /** the next film frame takes the scroll position directly (no glide) */
  snap: false,
}

const NAV_OFFSET = 88 // same offset Lenis uses for #links (components/motion/SmoothScroll.tsx)
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

let passTimer = 0
const endPass = () => {
  window.clearTimeout(passTimer)
  window.removeEventListener("scrollend", endPass)
  filmScroll.passing = false
  filmScroll.snap = true
}

/** jump straight to y; while it happens the film shows a still frame (cleared on scrollend) */
export function scrollPastFilm(y: number) {
  filmScroll.passing = true
  filmScroll.snap = true
  window.addEventListener("scrollend", endPass)
  window.clearTimeout(passTimer)
  passTimer = window.setTimeout(endPass, 600) // in case no scrollend comes (already there, older browsers)
  const lenis = filmScroll.lenis
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
  else window.scrollTo({ top: y, behavior: "instant" })
}

let curtain: HTMLDivElement | null = null
let busy = false

/** cream cover in → instant jump → cover out. Reduced motion: just the jump. */
export async function curtainJump(y: number, { fadeIn = 0.25, fadeOut = 0.3 } = {}) {
  if (reduced()) return scrollPastFilm(y)
  if (busy) return
  busy = true
  if (!curtain) {
    curtain = document.createElement("div")
    curtain.setAttribute("aria-hidden", "true")
    curtain.style.cssText =
      "position:fixed;inset:0;z-index:100;background:var(--color-cream);opacity:0;pointer-events:none"
    document.body.appendChild(curtain)
  }
  const fade = (from: number, to: number, s: number) =>
    curtain!.animate({ opacity: [from, to] }, { duration: s * 1000, easing: easings.snappy, fill: "forwards" }).finished
  try {
    await fade(0, 1, fadeIn)
    scrollPastFilm(y)
    // let the new spot paint once under the cover before lifting it
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    await fade(1, 0, fadeOut)
  } catch {
    curtain.style.opacity = "0"
  } finally {
    busy = false
  }
}

const docTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY

/** the film, while it's on the page (installFilmLinks): where it is and how the curtain plays */
let filmLinks: {
  film: HTMLElement
  pinnedLength: () => number
  timing: () => { fadeIn: number; fadeOut: number }
} | null = null

/**
 * Where a jump to `el` lands, by the same rules as same-page #links:
 * - toTop (the hero / the stay. logo) → the very top
 * - the section that holds the film (#corner) → the very start of the film (intro showing)
 * - anything else → its top, clear of the sticky nav
 * `crosses`: getting there passes through the film's pinned part (→ curtain jump).
 */
export function jumpPlan(el: HTMLElement, toTop = false) {
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const film = filmLinks?.film
  const isCorner = !toTop && !!film && el.contains(film)
  const y = toTop ? 0 : Math.min(max, Math.max(0, isCorner ? docTop(film!) : docTop(el) - NAV_OFFSET))
  let crosses = false
  if (filmLinks) {
    const filmTop = docTop(filmLinks.film)
    const filmEnd = filmTop + filmLinks.pinnedLength()
    const from = window.scrollY
    crosses = Math.max(from, y) > filmTop + 1 && Math.min(from, y) < filmEnd - 1
  }
  return { y, crosses, isCorner }
}

/**
 * Goes to `el` the way a same-page #link does: a curtain jump when the way crosses the film, otherwise
 * Lenis glides there. Then keyboard focus continues from there. Used by the #links below and by the
 * scroll progress buttons (components/layout/ScrollProgress.tsx). Doesn't touch the URL.
 */
export function jumpToSection(el: HTMLElement, { toTop = false } = {}) {
  const { y, crosses } = jumpPlan(el, toTop)
  window.dispatchEvent(new Event("stay:jump")) // closes the phone menu (Nav.tsx)
  if (crosses && filmLinks) void curtainJump(y, filmLinks.timing())
  else {
    const lenis = filmScroll.lenis
    // the phone menu stops Lenis while it is open (Nav.tsx) and only restarts it after it has closed, which is
    // after this line: a stopped Lenis ignores scrollTo, so the link did nothing. Restart it first.
    if (lenis?.isStopped) lenis.start()
    document.documentElement.removeAttribute("data-nav-open")
    if (lenis && !reduced()) lenis.scrollTo(y)
    else window.scrollTo({ top: y, behavior: reduced() ? "instant" : "smooth" })
  }
  // keyboard users continue from where they landed
  if (!el.hasAttribute("tabindex") && !el.matches("a,button,input,select,textarea")) el.setAttribute("tabindex", "-1")
  el.focus({ preventScroll: true })
}

/**
 * Catches clicks on same-page #links before Next.js and Lenis do (capture phase).
 * - Crossing the film's pinned part → curtain jump.
 * - "#corner" always lands at the very start of the film (intro showing).
 * - A plain link to this same page (the stay. logo) goes back up to the hero (curtain if it crosses the film).
 * - Everything else is left alone (Lenis glides as before).
 * The URL hash is updated, so the back button works.
 */
export function installFilmLinks(
  film: HTMLElement,
  pinnedLength: () => number,
  timing: () => { fadeIn: number; fadeOut: number },
) {
  filmLinks = { film, pinnedLength, timing }
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
    if (!a || a.target === "_blank") return
    const url = new URL(a.href, window.location.href)
    if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) return
    // a plain link to this same page (the stay. logo in the nav) → back up to the hero
    const toTop = !url.hash
    const el = toTop ? document.querySelector<HTMLElement>("[data-anim='hero']") : document.getElementById(decodeURIComponent(url.hash.slice(1)))
    if (!el) return

    const { crosses, isCorner } = jumpPlan(el, toTop)
    if (!crosses && !isCorner && !toTop) return // not our business: Lenis glides as usual

    e.preventDefault()
    e.stopPropagation() // neither Next.js nor Lenis handles this one
    const next = toTop ? url.pathname + url.search : url.hash
    if (toTop || window.location.hash === url.hash) history.replaceState(history.state, "", next)
    else history.pushState(history.state, "", next)
    jumpToSection(el, { toTop })
  }

  // back / forward between #links: the browser puts the page back instantly — take that spot directly
  const onPop = () => {
    filmScroll.snap = true
  }

  window.addEventListener("click", onClick, { capture: true })
  window.addEventListener("popstate", onPop)
  return () => {
    if (filmLinks?.film === film) filmLinks = null
    window.removeEventListener("click", onClick, { capture: true })
    window.removeEventListener("popstate", onPop)
  }
}
