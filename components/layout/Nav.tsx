"use client"

import Link from "next/link"
import { useLenis } from "lenis/react"
import { useEffect, useId, useState, type CSSProperties } from "react"
import { cn } from "@/lib/utils"
import { site } from "@/content/site"
import { Logo } from "@/components/ui/Logo"
import { WaveText } from "@/components/ui/WaveText"

/**
 * Top navigation.
 * tone="light" → roast on cream (homepage)
 * tone="dark"  → cream on cherry (menu page header)
 */
export function Nav({
  tone = "light",
  autoHide = false,
}: {
  tone?: "light" | "dark"
  /** Homepage: hides while scrolling down, slides back in on scroll up, oat backdrop once off the top. */
  autoHide?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [atTop, setAtTop] = useState(true)
  const [goingDown, setGoingDown] = useState(false)
  /** a section marked data-nav-hide (the v60 film) is under the nav: stay hidden, even on scroll up */
  const [overHidden, setOverHidden] = useState(false)
  const panelId = useId()
  const dark = tone === "dark"

  useEffect(() => {
    if (!autoHide) return

    let frame = 0
    let lastY = window.scrollY
    const update = () => {
      frame = 0
      const y = window.scrollY
      setAtTop(y < 8)
      // the nav's bottom edge: its height (80px phones, 92px from 640px, rounded up), plus the
      // announcement bar's part still on screen above it (0 once scrolled past or closed)
      const barBottom = document.querySelector(".bar")?.getBoundingClientRect().bottom ?? 0
      const navH = 96 + Math.max(0, barBottom)
      const over = [...document.querySelectorAll("[data-nav-hide]")].some((el) => {
        const r = el.getBoundingClientRect()
        return r.top < navH && r.bottom > 0
      })
      setOverHidden(over)
      if (over) setOpen(false)
      if (Math.abs(y - lastY) < 6) return // ignore jitter
      setGoingDown(y > lastY)
      lastY = y
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
    }
  }, [autoHide])

  const hidden = autoHide && (overHidden || (!atTop && goingDown && !open))
  const solid = autoHide && !atTop

  // a #link that jumps past the v60 film is handled before this menu sees the click (film-scroll.ts)
  useEffect(() => {
    const close = () => setOpen(false)
    window.addEventListener("stay:jump", close)
    return () => window.removeEventListener("stay:jump", close)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  // phone menu open: the page behind (dimmed) doesn't scroll. Lenis stops, and html[data-nav-open] stops a
  // finger's native scroll (globals.css). The panel only exists below 768px, so this never runs on desktop.
  const lenis = useLenis()
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    root.toggleAttribute("data-nav-open", true)
    lenis?.stop()
    // turned (or resized) to desktop width while open: the panel is gone there, so close
    const wide = matchMedia("(min-width: 768px)")
    const onWide = () => wide.matches && setOpen(false)
    wide.addEventListener("change", onWide)
    return () => {
      root.removeAttribute("data-nav-open")
      lenis?.start()
      wide.removeEventListener("change", onWide)
    }
  }, [open, lenis])

  const linkClass = cn(
    "nav-link wave-host inline-flex min-h-11 items-center rounded-full px-3 text-[17px] font-bold",
    dark
      ? "text-cream [--nl-hover:color-mix(in_srgb,var(--color-cream)_10%,transparent)]"
      : solid
        ? "text-roast [--nl-hover:var(--color-cream)]"
        : "text-roast [--nl-hover:var(--color-oat)]",
  )
  const ctaClass = cn(
    "btn inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] px-6 text-[16px] font-bold",
    dark ? "btn--cream border-cream bg-cream text-roast" : "btn--roast border-roast bg-roast text-cream",
  )

  return (
    <header
      className={cn(
        "z-30",
        dark ? "text-cream" : "text-roast",
        autoHide
          ? "sticky top-0 transition-[translate,background-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          : "relative",
        hidden && "-translate-y-full",
        solid && "bg-oat shadow-[0_1px_0_rgb(58_25_20/0.1)]",
      )}
      data-anim="nav"
      inert={hidden || undefined}
    >
      {/* phones: dims the whole page behind the open menu (roast at 50%); a tap on it closes the menu.
          Before the nav bar, so the bar (logo, ×) and the panel stay crisp on top of it.
          Not focusable (the × button and Escape close it too), hidden from screen readers. */}
      <div aria-hidden="true" data-open={open || undefined} className="nav-dim md:hidden" onClick={() => setOpen(false)} />

      <nav aria-label="Main" className="relative flex w-full items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-6 lg:px-10">
        <Link href="/" aria-label={site.nav.homeLabel} className="inline-flex min-h-11 items-center">
          <Logo className="h-9 sm:h-10" />
        </Link>

        {/* desktop */}
        <div className="hidden items-center gap-2 md:flex">
          <ul className="flex items-center gap-1">
            {site.nav.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} aria-label={link.label} className={linkClass}>
                  <WaveText text={link.label} />
                </Link>
              </li>
            ))}
          </ul>
          <Link href={site.nav.cta.href} className={cn(ctaClass, "ml-3")} data-magnetic="">
            {site.nav.cta.label}
          </Link>
        </div>

        {/* mobile toggle */}
        <button
          type="button"
          className={cn(
            "nav-link press inline-flex size-12 items-center justify-center rounded-full md:hidden",
            dark
              ? "[--nl-hover:color-mix(in_srgb,var(--color-cream)_10%,transparent)]"
              : solid
                ? "[--nl-hover:var(--color-cream)]"
                : "[--nl-hover:var(--color-oat)]",
          )}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={open ? site.nav.closeMenu : site.nav.openMenu}
          onClick={() => setOpen((v) => !v)}
        >
          {/* three wavy "pour" lines; opening folds the outer two into a hand-drawn ×, the short one slips away
              (all transform + opacity, see .nav-icon in globals.css) */}
          <svg
            viewBox="0 0 24 24"
            className="nav-icon size-7"
            data-open={open || undefined}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <g className="nav-icon__move nav-icon__move--top">
              <path className="nav-icon__turn nav-icon__turn--top" d="M4 12q2-1.7 4 0t4 0t4 0t4 0" />
            </g>
            <path className="nav-icon__mid" d="M10 12q2-1.7 4 0t4 0" />
            <g className="nav-icon__move nav-icon__move--bottom">
              <path className="nav-icon__turn nav-icon__turn--bottom" d="M4 12q2-1.7 4 0t4 0t4 0t4 0" />
            </g>
          </svg>
        </button>
      </nav>

      {/* mobile panel: always in the page so it can ease in and out; inert (unreachable) while closed */}
      <div
        id={panelId}
        data-open={open || undefined}
        inert={!open || undefined}
        className="nav-panel absolute inset-x-0 top-full px-5 md:hidden"
      >
        <div className={cn("blob-b p-6 text-center", dark ? "bg-cream text-roast" : "bg-oat text-roast")}>
          <ul className="flex flex-col items-center gap-1">
            {site.nav.links.map((link, i) => (
              <li key={link.href} className="nav-panel__item" style={{ "--i": i } as CSSProperties}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  aria-label={link.label}
                  className="wave-host flex min-h-12 items-center justify-center px-4 text-[28px] font-bold"
                >
                  <WaveText text={link.label} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="nav-panel__item mt-4" style={{ "--i": site.nav.links.length } as CSSProperties}>
            <Link
              href={site.nav.cta.href}
              onClick={() => setOpen(false)}
              className="btn btn--roast flex min-h-[52px] items-center justify-center rounded-full border-[1.5px] border-roast bg-roast px-6 font-bold text-cream"
            >
              {site.nav.cta.label}
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
