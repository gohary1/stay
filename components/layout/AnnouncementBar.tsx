"use client"

import { Fragment, useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { announcement } from "@/content/announcement"
import { HouseIcon } from "@/components/icons/Icons"
import { BAR_CLOSED_CLASS, BAR_CLOSED_KEY } from "./announcement-bar"

/**
 * The announcement bar above the nav, on every page (mounted once in app/layout.tsx).
 * Same height and colours everywhere so the nav never jumps between pages; only the content changes:
 *   /menu → the slow ticker of menu highlights, everything else → the "house stamp" (links to the map).
 * It is a normal block (not sticky): it scrolls away and the sticky nav takes the top as before.
 * Closing (×) is remembered for 7 days. Styles: the "announcement bar" block in app/globals.css.
 * Words: content/announcement.ts. Sizes + speed: announcement-bar.ts (dev: ?tune=bar).
 */

// DEV ONLY: the "announcement bar" group for the tuning panel (?tune=bar). Dropped from production builds.
const loadTune = process.env.NODE_ENV === "development" ? () => import("./dev/announcement-bar-tune") : null

export function AnnouncementBar() {
  const pathname = usePathname()
  const isMenu = pathname === "/menu"
  const ref = useRef<HTMLElement>(null)

  // the ticker only moves while the bar is on screen
  useEffect(() => {
    const bar = ref.current
    if (!bar || !isMenu) return
    const io = new IntersectionObserver(([e]) => bar.toggleAttribute("data-offscreen", !e.isIntersecting))
    io.observe(bar)
    return () => io.disconnect()
  }, [isMenu])

  useEffect(() => {
    if (!loadTune || !new URLSearchParams(window.location.search).has("tune")) return
    let off: (() => void) | undefined
    let gone = false
    loadTune().then((m) => {
      if (!gone) off = m.registerAnnouncementBarTuning()
    })
    return () => {
      gone = true
      off?.()
    }
  }, [])

  const close = () => {
    document.documentElement.classList.add(BAR_CLOSED_CLASS)
    try {
      localStorage.setItem(BAR_CLOSED_KEY, String(Date.now()))
    } catch {}
    // the × is gone now: keyboard users continue from the nav's first link
    document.querySelector<HTMLElement>('[data-anim="nav"] a[href]')?.focus({ preventScroll: true })
  }

  const items = announcement.menu.ticker
  // one half of the strip: the items three times over, so it is wider than any screen;
  // the strip holds two halves and slides by exactly one half, so the loop is seamless
  const half = [...items, ...items, ...items]

  return (
    <aside ref={ref} aria-label={announcement.label} className="bar" data-bar={isMenu ? "ticker" : "stamp"}>
      {isMenu ? (
        <div className="bar-ticker">
          <div className="bar-ticker__track" aria-hidden="true">
            {[0, 1].map((h) => (
              <span key={h} className="bar-ticker__half">
                {half.map((t, i) => (
                  <Fragment key={i}>
                    <span className="bar-ticker__item">{t}</span>
                    <span className="bar-ticker__star">✦</span>
                  </Fragment>
                ))}
              </span>
            ))}
          </div>
          {/* reduced motion: no movement, just the first item */}
          <span className="bar-ticker__static" aria-hidden="true">
            {items[0]}
          </span>
          <p className="sr-only">
            {announcement.menu.srIntro} {items.join(", ")}.
          </p>
        </div>
      ) : (
        <a
          href={announcement.stamp.href}
          target="_blank"
          rel="noopener noreferrer"
          className="bar-stamp"
          aria-label={announcement.stamp.linkLabel}
        >
          <span className="bar-stamp__icon" aria-hidden="true">
            <HouseIcon className="size-full" />
          </span>
          <span className="bar-stamp__title">{announcement.stamp.title}</span>
          <span className="bar-stamp__line">{announcement.stamp.line}</span>
          <span className="bar-stamp__arrow" aria-hidden="true">
            →
          </span>
        </a>
      )}
      <button type="button" className="bar-close" aria-label={announcement.closeLabel} onClick={close}>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </aside>
  )
}
