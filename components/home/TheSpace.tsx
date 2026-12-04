"use client"

import Image from "next/image"
import { useEffect, useRef, type CSSProperties } from "react"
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
 * Touch screens: the row glides after the scroll a little (`followPhone`): phones scroll natively, and setting the
 * row exactly to the scroll position every frame looked jittery there.
 * Photos: all five start loading once the section is about a screen away. Safari on iPhone left the later ones
 * (which slide in sideways, inside a clipped row) unloaded, so the end of the row was blank.
 * Reduced motion: no pinning, just a normal sideways row to swipe or scroll (keyboard: arrow keys).
 * Under the row, a small guide says "keep scrolling" with a bar that fills as the row moves
 * (reduced motion: "swipe sideways" instead, no bar).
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

  useEffect(() => {
    const pin = pinRef.current
    const stage = stageRef.current
    const scroller = scrollerRef.current
    const row = rowRef.current
    if (!pin || !stage || !scroller || !row) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const touch = window.matchMedia("(pointer: coarse)")

    let x = NaN
    let target = NaN
    let lastT = 0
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
    const update = (now = performance.now(), settle = false) => {
      const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0
      lastT = now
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
      target = -ease.current(p) * max
      // touch screens glide towards it (smooth on phones); anything else, or a jump / settle, goes straight there
      const k = touch.matches ? tuning.current.followPhone : 0
      let next = target
      // (a big jump, like a link landing mid-section, goes straight there too)
      if (k > 0 && !settle && Number.isFinite(x) && dt > 0 && Math.abs(target - x) < scroller.clientWidth * 1.5) {
        next = x + (target - x) * (1 - Math.exp(-dt * k))
        if (Math.abs(target - next) < 0.15) next = target
      }
      next = Math.round(next * 100) / 100
      if (next !== x) {
        x = next
        row.style.transform = `translate3d(${x}px,0,0)`
      }
    }

    const setMode = () => {
      const reduced = motion.matches
      // pinned: the nav stays out of the way while the stage fills the screen (Nav.tsx)
      pin.toggleAttribute("data-nav-hide", !reduced && !fits)
      // reduced motion: the row is a normal scroll area, reachable by keyboard
      if (reduced) {
        scroller.setAttribute("tabindex", "0")
        row.style.transform = ""
        x = NaN
        guideRef.current?.removeAttribute("data-done")
      } else scroller.removeAttribute("tabindex")
      shownP = NaN
      update(performance.now(), true)
    }
    measure()
    setMode()
    motion.addEventListener("change", setMode)
    // photos change size with the screen, so check again whenever the row or its box resizes
    const ro = new ResizeObserver(() => {
      measure()
      update(performance.now(), true)
    })
    ro.observe(row)
    ro.observe(scroller)

    // only runs while the section is on (or near) the screen
    let raf = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      update(now)
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !raf) raf = requestAnimationFrame(tick)
        else if (!e.isIntersecting && raf) {
          cancelAnimationFrame(raf)
          raf = 0
          lastT = 0
          update(performance.now(), true) // settle at the start or end
        }
      },
      { rootMargin: "200px 0px" },
    )
    io.observe(pin)

    // load every photo once the section is about a screen away (not each one at the last moment: iPhone Safari
    // left the ones that slide in sideways blank)
    const loadAll = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        for (const img of row.querySelectorAll("img")) img.loading = "eager"
        loadAll.disconnect()
      },
      { rootMargin: "100% 0px" },
    )
    loadAll.observe(pin)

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
          update(performance.now(), true)
        })
      })
    }

    return () => {
      gone = true
      offTune?.()
      io.disconnect()
      loadAll.disconnect()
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
                  style={{ "--share": photo.heightShare, aspectRatio: `${photo.width} / ${photo.height}` } as CSSProperties}
                >
                  <figure className="space-photo__fig">
                    {photo.src ? (
                      <Image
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
