"use client"

import Link from "next/link"
import { useEffect, useId, useState } from "react"
import { cn } from "@/lib/utils"
import { site } from "@/content/site"
import { Logo } from "@/components/ui/Logo"

/**
 * Top navigation.
 * tone="light" → roast on cream (homepage)
 * tone="dark"  → cream on cherry (menu page header)
 */
export function Nav({
  tone = "light",
  hideInHero = false,
}: {
  tone?: "light" | "dark"
  /** Homepage: shown at the very top, hidden while scrolling through the hero, pinned after it. */
  hideInHero?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState<"top" | "hero" | "past">("top")
  const panelId = useId()
  const dark = tone === "dark"

  useEffect(() => {
    if (!hideInHero) return
    const hero = document.querySelector<HTMLElement>('[data-anim="hero"]')
    if (!hero) return

    let frame = 0
    const update = () => {
      frame = 0
      if (window.scrollY < 8) return setPhase("top")
      setPhase(hero.getBoundingClientRect().bottom > 0 ? "hero" : "past")
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [hideInHero])

  const hidden = hideInHero && phase === "hero" && !open
  const pinned = hideInHero && phase === "past"

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  const linkClass = cn(
    "inline-flex min-h-11 items-center rounded-full px-3 text-[17px] font-bold transition-colors",
    dark ? "text-cream hover:bg-cream/10" : "text-roast hover:bg-oat",
  )
  const ctaClass = cn(
    "inline-flex min-h-11 items-center justify-center rounded-full px-6 text-[16px] font-bold transition-colors",
    dark ? "bg-cream text-roast hover:bg-oat" : "bg-roast text-cream hover:bg-cherry",
  )

  return (
    <header
      className={cn(
        "z-30",
        dark ? "text-cream" : "text-roast",
        hideInHero
          ? "sticky top-0 transition-[translate,background-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          : "relative",
        hidden && "-translate-y-full",
        pinned && "bg-cream/90 shadow-[0_1px_0_rgb(58_25_20/0.08)] backdrop-blur-md",
      )}
      data-anim="nav"
      inert={hidden || undefined}
    >
      <nav aria-label="Main" className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-6">
        <Link href="/" aria-label={site.nav.homeLabel} className="inline-flex min-h-11 items-center">
          <Logo className="h-9 sm:h-10" />
        </Link>

        {/* desktop */}
        <div className="hidden items-center gap-2 md:flex">
          <ul className="flex items-center gap-1">
            {site.nav.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={site.nav.cta.href} className={cn(ctaClass, "ml-3")}>
            {site.nav.cta.label}
          </Link>
        </div>

        {/* mobile toggle */}
        <button
          type="button"
          className={cn(
            "inline-flex size-12 items-center justify-center rounded-full md:hidden",
            dark ? "hover:bg-cream/10" : "hover:bg-oat",
          )}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={open ? site.nav.closeMenu : site.nav.openMenu}
          onClick={() => setOpen((v) => !v)}
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
            {open ? (
              <>
                <path d="M6 6.5 18 17.8" />
                <path d="M17.8 6.2 6.2 17.6" />
              </>
            ) : (
              <>
                <path d="M4 7.2c5.4-.4 10.8-.3 16 .1" />
                <path d="M4 12.1c5.4-.3 10.8-.2 16 0" />
                <path d="M4 16.9c5.4-.2 10.8 0 16-.2" />
              </>
            )}
          </svg>
        </button>
      </nav>

      {/* mobile panel */}
      <div
        id={panelId}
        hidden={!open}
        className={cn("absolute inset-x-0 top-full px-5 md:hidden", !open && "hidden")}
      >
        <div className={cn("blob-b p-6", dark ? "bg-cream text-roast" : "bg-oat text-roast")}>
          <ul className="flex flex-col gap-1">
            {site.nav.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center text-[28px] font-bold"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={site.nav.cta.href}
            onClick={() => setOpen(false)}
            className="mt-4 flex min-h-[52px] items-center justify-center rounded-full bg-roast px-6 font-bold text-cream hover:bg-cherry"
          >
            {site.nav.cta.label}
          </Link>
        </div>
      </div>
    </header>
  )
}
