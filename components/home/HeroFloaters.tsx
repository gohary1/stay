"use client"

import { useEffect, useRef, type CSSProperties } from "react"
import { cn } from "@/lib/utils"

/**
 * Blurred, slowly floating toppers / ice / beans behind the hero headline (decorative only).
 * Three nested layers per item so the transforms never fight:
 *   outer  → mouse parallax (desktop only, set from JS via --mx / --my)
 *   middle → idle float (CSS keyframes in globals.css)
 *   inner  → the blur (static, so the browser can cache it)
 * Bigger items are blurrier and move more, so they read as closer to the camera.
 * Both motions switch off with prefers-reduced-motion.
 * The mouse position (--mx / --my, -0.5…0.5) is written on the hero <section>, so the cup uses it too.
 *
 * Scroll parallax (phones + desktop): while the hero is on screen, how far it has scrolled (--hs, px, eased)
 * is written on the headline, the cup and this layer. globals.css turns it into different speeds per layer:
 * the headline drifts slower than the page, the cup faster, the floaters by their depth. Gentle (about
 * 40–70px over the whole hero), 80% on phones, off with reduced motion.
 * The same scroll check fades the "drag to turn me." caption out once you've scrolled on past the hero's top.
 */

type Kind = "topper" | "ice" | "bean"
type Item = {
  kind: Kind
  /** position inside the hero, as CSS (keep to the edges, away from the cup) */
  pos: CSSProperties
  /** width, as CSS (clamp so phones get smaller ones) */
  size: string
  blur: number
  /** parallax strength in px (deeper/closer = more) */
  depth: number
  rotate: number
  duration: number
  delay: number
  /** hidden on phones (< 768px) */
  desktopOnly?: boolean
}

const items: Item[] = [
  { kind: "topper", pos: { left: "-3%", top: "10%" }, size: "clamp(120px, 17vw, 260px)", blur: 12, depth: 34, rotate: -14, duration: 11, delay: 0 },
  { kind: "ice", pos: { right: "5%", top: "12%" }, size: "clamp(56px, 8vw, 120px)", blur: 6, depth: 16, rotate: 12, duration: 8, delay: -2 },
  { kind: "bean", pos: { left: "9%", top: "64%" }, size: "clamp(34px, 4vw, 60px)", blur: 4, depth: 10, rotate: 28, duration: 7, delay: -4 },
  { kind: "ice", pos: { right: "-2%", bottom: "6%" }, size: "clamp(90px, 13vw, 190px)", blur: 14, depth: 30, rotate: -10, duration: 12, delay: -6 },
  { kind: "bean", pos: { right: "21%", top: "5%" }, size: "clamp(30px, 3vw, 48px)", blur: 4, depth: 8, rotate: -36, duration: 6, delay: -1, desktopOnly: true },
  { kind: "topper", pos: { left: "4%", bottom: "4%" }, size: "clamp(80px, 9vw, 140px)", blur: 7, depth: 18, rotate: 18, duration: 9, delay: -3, desktopOnly: true },
  { kind: "ice", pos: { left: "20%", top: "3%" }, size: "clamp(40px, 5vw, 76px)", blur: 5, depth: 12, rotate: 20, duration: 10, delay: -5, desktopOnly: true },
  { kind: "bean", pos: { right: "11%", top: "52%" }, size: "clamp(50px, 6vw, 90px)", blur: 9, depth: 22, rotate: 60, duration: 8.5, delay: -7, desktopOnly: true },
]

function Art({ kind }: { kind: Kind }) {
  if (kind === "topper") {
    // the real paper topper artwork, trimmed from design/source-images/assets/paper.png
    // eslint-disable-next-line @next/next/no-img-element
    // fetchPriority high: it's the page's largest image on first paint (LCP)
    return <img src="/images/assets/topper-float.webp" alt="" width={480} height={285} fetchPriority="high" className="block h-auto w-full" />
  }
  if (kind === "ice") {
    return (
      <svg viewBox="0 0 100 100" className="block h-auto w-full">
        <rect x="6" y="6" width="88" height="88" rx="24" className="fill-oat stroke-roast" fillOpacity={0.75} strokeOpacity={0.16} strokeWidth={2.5} />
        <rect x="20" y="18" width="34" height="13" rx="6.5" className="fill-cream" fillOpacity={0.95} />
        <rect x="20" y="38" width="10" height="26" rx="5" className="fill-cream" fillOpacity={0.7} />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 60 80" className="block h-auto w-full">
      <ellipse cx="30" cy="40" rx="26" ry="36" className="fill-roast" />
      <path d="M31 6c-9 10-9 22-2 34s7 24-2 34" className="stroke-oat" fill="none" strokeWidth={4} strokeLinecap="round" />
    </svg>
  )
}

export function HeroFloaters() {
  const layer = useRef<HTMLDivElement>(null)

  // gentle mouse parallax — desktop with a real mouse only, never with reduced motion
  useEffect(() => {
    // --mx / --my go on the whole hero section, so the cup (.hero-cup) can drift with the mouse too
    const el = layer.current?.closest("section") ?? layer.current
    if (!el) return
    const mq = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)")

    let frame = 0
    let x = 0, y = 0, tx = 0, ty = 0

    const tick = () => {
      x += (tx - x) * 0.07
      y += (ty - y) * 0.07
      el.style.setProperty("--mx", x.toFixed(4))
      el.style.setProperty("--my", y.toFixed(4))
      frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.0005 ? requestAnimationFrame(tick) : 0
    }
    const onMove = (e: PointerEvent) => {
      tx = e.clientX / window.innerWidth - 0.5
      ty = e.clientY / window.innerHeight - 0.5
      if (!frame) frame = requestAnimationFrame(tick)
    }
    const start = () => window.addEventListener("pointermove", onMove, { passive: true })
    const stop = () => {
      window.removeEventListener("pointermove", onMove)
      cancelAnimationFrame(frame)
      frame = 0
      tx = ty = x = y = 0
      el.style.setProperty("--mx", "0")
      el.style.setProperty("--my", "0")
    }
    const sync = () => (mq.matches ? start() : stop())

    sync()
    mq.addEventListener("change", sync)
    return () => {
      mq.removeEventListener("change", sync)
      stop()
    }
  }, [])

  // scroll parallax: --hs = px scrolled past the hero's top (0 at the top), eased, only while the hero is on screen.
  // Written only on the three layers that use it (headline, cup, floaters), so the rest of the hero isn't
  // re-styled every frame. It glides toward the scroll position with its own easing (frame-rate independent),
  // so it stays smooth whatever the scroll does (Lenis, a flick on a phone, a scrollbar drag).
  useEffect(() => {
    const hero = layer.current?.closest("section")
    if (!hero) return
    const targets = [layer.current, hero.querySelector<HTMLElement>(".hero-title"), hero.querySelector<HTMLElement>(".hero-cup")].filter(
      (t): t is HTMLElement => !!t,
    )
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    const phone = window.matchMedia("(max-width: 767px)")
    const EASE_MS = 110 // how quickly the layers catch up with the scroll (lower = snappier)
    let heroTop = 0
    let heroH = 0
    let current = 0
    let frame = 0
    let lastT = 0
    let onScreen = true
    const measure = () => {
      const r = hero.getBoundingClientRect()
      heroTop = r.top + window.scrollY
      heroH = r.height
    }
    const target = () => Math.min(Math.max(window.scrollY - heroTop, 0), heroH) * (phone.matches ? 0.8 : 1)
    const write = (v: number) => {
      const s = v.toFixed(2)
      for (const t of targets) t.style.setProperty("--hs", s)
    }
    const tick = (now: number) => {
      const dt = lastT ? Math.min(now - lastT, 64) : 16
      lastT = now
      const goal = target()
      current += (goal - current) * (1 - Math.exp(-dt / EASE_MS))
      if (Math.abs(goal - current) < 0.05) current = goal
      write(current)
      frame = current !== goal && onScreen ? requestAnimationFrame(tick) : 0
      if (!frame) lastT = 0
    }
    // the "drag to turn me." caption shows only while you're at the hero: data-away once scrolled more than
    // AWAY_PX past its top, back under BACK_PX (a little gap between the two, so it doesn't flicker at the edge)
    const AWAY_PX = 140
    const BACK_PX = 100
    let away = false
    const checkAway = () => {
      const past = window.scrollY - heroTop
      const next = away ? past > BACK_PX : past > AWAY_PX
      if (next !== away) hero.toggleAttribute("data-away", (away = next))
    }
    const queue = () => {
      checkAway() // also with reduced motion (the caption then just appears / disappears)
      if (reduced.matches || !onScreen || frame) return
      frame = requestAnimationFrame(tick)
    }
    const reset = () => {
      cancelAnimationFrame(frame)
      frame = 0
      lastT = 0
      if (reduced.matches) {
        current = 0
        for (const t of targets) t.style.removeProperty("--hs")
        return
      }
      measure()
      current = target()
      write(current)
    }
    const io = new IntersectionObserver(([en]) => {
      onScreen = en.isIntersecting
      if (onScreen) queue()
    })
    io.observe(hero)
    const ro = new ResizeObserver(() => {
      measure()
      queue()
    })
    ro.observe(hero)
    reset()
    checkAway()
    window.addEventListener("scroll", queue, { passive: true })
    reduced.addEventListener("change", reset)
    phone.addEventListener("change", queue)
    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener("scroll", queue)
      reduced.removeEventListener("change", reset)
      phone.removeEventListener("change", queue)
      for (const t of targets) t.style.removeProperty("--hs")
      hero.removeAttribute("data-away")
    }
  }, [])

  return (
    <div ref={layer} aria-hidden="true" className="hero-floaters pointer-events-none absolute inset-0 -z-10">
      {items.map((item, i) => (
        <div
          key={i}
          className={cn("hero-floater absolute", item.desktopOnly && "max-md:hidden")}
          style={{ ...item.pos, width: item.size, "--d": item.depth } as CSSProperties}
        >
          <div
            className="hero-floater__bob"
            style={{ "--r0": `${item.rotate}deg`, "--dur": `${item.duration}s`, "--delay": `${item.delay}s` } as CSSProperties}
          >
            {/* --hero-floater-blur (hero-tuning.ts) is the blurriest item's blur; the rest scale with it (14px = as designed) */}
            <div style={{ filter: `blur(calc(${item.blur} * var(--hero-floater-blur, 14px) / 14))` }}>
              <Art kind={item.kind} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
