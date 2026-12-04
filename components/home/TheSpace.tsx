"use client"

import Image from "next/image"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { space } from "@/content/home"
import { Container } from "@/components/ui/Container"
import { Heading } from "@/components/ui/Typography"
import { spaceCssVars, spaceDefaults, spaceEase, type SpaceTuning } from "./the-space"

// DEV ONLY: the "the space" group for the tuning panel (?tune=space). Dropped from production builds.
const loadTune = process.env.NODE_ENV === "development" ? () => import("./dev/the-space-tune") : null

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/**
 * "the space": a walk through the room. The stage pins (sticky inside a tall wrapper, plain CSS like
 * the v60 film), and scrolling down slides the row of photos sideways. The row's position comes from
 * where the section sits on screen, so it follows Lenis without hooking into it. Transform only.
 * Touch screens (phones, iPads) and reduced motion: no pinning, just a normal sideways row that people swipe
 * if they want to (keyboard: arrow keys). Nobody has to scroll through every photo to move on, and it's the
 * browser's own smooth scrolling: iPhone Safari drew the pinned, script-moved row blank and a bit jittery.
 * Photos: all five start loading once the section is about a screen away.
 * Under the row, a small guide says "keep scrolling" with a bar that fills as the row moves
 * (swipe mode: "swipe sideways" instead, no bar).
 * Words + photos: `space` in content/home.ts. Sizes + scroll length + easing: the-space.ts (dev: ?tune=space).
 * Styles: the "the space" block in app/globals.css.
 */
export function TheSpace() {
  const sectionRef = useRef<HTMLElement>(null)
  const pinRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const rowRef = useRef<HTMLUListElement>(null)
  const guideRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)
  const tuning = useRef<SpaceTuning>(spaceDefaults)
  const ease = useRef(spaceEase(spaceDefaults.easing))
  // true once the section is about a screen away: the photos are then rendered with loading="eager"
  const [near, setNear] = useState(false)

  useEffect(() => {
    const pin = pinRef.current
    const stage = stageRef.current
    const scroller = scrollerRef.current
    const row = rowRef.current
    if (!pin || !stage || !scroller || !row) return
    // swipe mode instead of the pinned drift: touch screens and reduced motion (same query as the CSS)
    const motion = window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)")

    let x = NaN
    let shownP = NaN
    let fits = false
    // do all the photos already fit on screen? then there is nothing to scroll through: no pin, no guide
    const measure = () => {
      const nowFits = row.offsetWidth - scroller.clientWidth <= 2
      if (nowFits === fits) return
      fits = nowFits
      sectionRef.current?.toggleAttribute("data-fits", fits)
      pin.toggleAttribute("data-nav-hide", !fits && !motion.matches)
      if (fits) {
        row.style.transform = ""
        x = NaN
      }
      shownP = NaN
    }
    const update = () => {
      if (motion.matches || fits) return
      const len = pin.offsetHeight - stage.offsetHeight
      const p = len > 0 ? clamp01(-pin.getBoundingClientRect().top / len) : 0
      // the guide: its bar fills as you go, and it fades out once the last photo is in
      const gp = Math.round(p * 1000) / 1000
      if (gp !== shownP) {
        shownP = gp
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${gp})`
        guideRef.current?.toggleAttribute("data-done", gp > 0.97)
      }
      // slide until the last photo sits at the same distance from the right edge as the first from the left
      const max = Math.max(0, row.offsetWidth - scroller.clientWidth)
      const next = Math.round(-ease.current(p) * max * 10) / 10
      if (next !== x) {
        x = next
        row.style.transform = `translate3d(${x}px,0,0)`
      }
    }

    const setMode = () => {
      const reduced = motion.matches
      // pinned: the nav stays out of the way while the stage fills the screen (Nav.tsx)
      pin.toggleAttribute("data-nav-hide", !reduced && !fits)
      // swipe mode: the row is a normal scroll area, reachable by keyboard
      if (reduced) {
        scroller.setAttribute("tabindex", "0")
        row.style.transform = ""
        x = NaN
        guideRef.current?.removeAttribute("data-done")
      } else scroller.removeAttribute("tabindex")
      shownP = NaN
      update()
    }
    measure()
    setMode()
    motion.addEventListener("change", setMode)
    // photos change size with the screen, so check again whenever the row or its box resizes
    const ro = new ResizeObserver(() => {
      measure()
      update()
    })
    ro.observe(row)
    ro.observe(scroller)

    // only runs while the section is on (or near) the screen
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      update()
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !raf) raf = requestAnimationFrame(tick)
        else if (!e.isIntersecting && raf) {
          cancelAnimationFrame(raf)
          raf = 0
          update() // settle at the start or end
        }
      },
      { rootMargin: "200px 0px" },
    )
    io.observe(pin)

    // load every photo once the section is about a screen away. The photos are re-created as eager images
    // (key change below): iPhone Safari doesn't load lazy images that sit sideways in a scroll row, and
    // ignores switching an existing image from lazy to eager, so the end of the row stayed blank there.
    const loadAll = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        setNear(true)
        loadAll.disconnect()
      },
      { rootMargin: "100% 0px" },
    )
    loadAll.observe(pin)

    // swipe mode: the "swipe sideways" hint fades away once someone starts swiping (and stays gone)
    const onSideways = () => {
      if (!motion.matches || scroller.scrollLeft < 8) return
      guideRef.current?.setAttribute("data-swiped", "")
      scroller.removeEventListener("scroll", onSideways)
    }
    scroller.addEventListener("scroll", onSideways, { passive: true })

    // dev + ?tune=space: let the panel drive the drift
    let offTune: (() => void) | undefined
    let gone = false
    if (loadTune && new URLSearchParams(window.location.search).has("tune")) {
      loadTune().then((m) => {
        if (gone) return
        offTune = m.registerSpaceTuning((t) => {
          tuning.current = t
          ease.current = spaceEase(t.easing)
          for (const [k, v] of Object.entries(spaceCssVars(t))) sectionRef.current?.style.setProperty(k, v)
          x = NaN
          update()
        })
      })
    }

    return () => {
      gone = true
      offTune?.()
      io.disconnect()
      loadAll.disconnect()
      scroller.removeEventListener("scroll", onSideways)
      ro.disconnect()
      cancelAnimationFrame(raf)
      motion.removeEventListener("change", setMode)
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      id="space"
      aria-labelledby="space-title"
      className="space"
      data-anim="space"
      style={spaceCssVars(spaceDefaults) as CSSProperties}
    >
      <div ref={pinRef} className="space-pin">
        <div ref={stageRef} className="space-stage">
          <Container className="space-head">
            <Heading className="text-roast">
              <span id="space-title">{space.title}</span>
            </Heading>
            <p className="space-intro">{space.intro}</p>
          </Container>

          <div ref={scrollerRef} className="space-scroller" aria-label={space.rowLabel} role="region">
            <ul ref={rowRef} className="space-row">
              {space.photos.map((photo) => (
                <li
                  key={photo.caption}
                  className="space-photo"
                  style={{ "--share": photo.heightShare, "--ratio": (photo.width / photo.height).toFixed(4) } as CSSProperties}
                >
                  <figure className="space-photo__fig">
                    {photo.src ? (
                      <Image
                        key={near ? "eager" : "lazy"}
                        loading={near ? "eager" : "lazy"}
                        src={photo.src}
                        alt={photo.alt}
                        width={photo.width}
                        height={photo.height}
                        sizes="(min-width: 768px) 40vw, 85vw"
                        className="space-photo__img"
                      />
                    ) : (
                      // placeholder until the real photo arrives (warm gradient from the brand colours)
                      <div className="space-photo__ph" role="img" aria-label={photo.alt} />
                    )}
                    <figcaption className="space-photo__cap">{photo.caption}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>

          {/* the guide: tells you to keep scrolling (the row moves as you scroll down), with a bar that
              fills as you go. Hidden (data-fits on the section) when every photo already fits on screen. Decorative: the photos are all reachable without it. */}
          <Container>
            <div ref={guideRef} className="space-guide" aria-hidden="true">
              <span className="space-guide__track">
                <span ref={fillRef} className="space-guide__fill" />
              </span>
              <span className="space-guide__label space-guide__label--scroll">
                {space.scrollHint}
                <svg viewBox="0 0 16 16" className="space-guide__arrow" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 2.5v10.5" />
                  <path d="m3.5 8.5 4.5 4.5 4.5-4.5" />
                </svg>
              </span>
              <span className="space-guide__label space-guide__label--swipe">
                {space.swipeHint}
                <svg viewBox="0 0 16 16" className="space-guide__arrow" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 8h10.5" />
                  <path d="m8.5 3.5 4.5 4.5-4.5 4.5" />
                </svg>
              </span>
            </div>
          </Container>
        </div>
      </div>
    </section>
  )
}
