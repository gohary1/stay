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
 * Reduced motion: no pinning, just a normal sideways row to swipe or scroll (keyboard: arrow keys).
 * Words + photos: `space` in content/home.ts. Sizes + scroll length + easing: the-space.ts (dev: ?tune=space).
 * Styles: the "the space" block in app/globals.css.
 */
export function TheSpace() {
  const sectionRef = useRef<HTMLElement>(null)
  const pinRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const rowRef = useRef<HTMLUListElement>(null)
  const tuning = useRef<SpaceTuning>(spaceDefaults)
  const ease = useRef(spaceEase(spaceDefaults.easing))

  useEffect(() => {
    const pin = pinRef.current
    const stage = stageRef.current
    const scroller = scrollerRef.current
    const row = rowRef.current
    if (!pin || !stage || !scroller || !row) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")

    let x = NaN
    const update = () => {
      if (motion.matches) return
      const len = pin.offsetHeight - stage.offsetHeight
      const p = len > 0 ? clamp01(-pin.getBoundingClientRect().top / len) : 0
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
      pin.toggleAttribute("data-nav-hide", !reduced)
      // reduced motion: the row is a normal scroll area, reachable by keyboard
      if (reduced) {
        scroller.setAttribute("tabindex", "0")
        row.style.transform = ""
        x = NaN
      } else scroller.removeAttribute("tabindex")
      update()
    }
    setMode()
    motion.addEventListener("change", setMode)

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
        </div>
      </div>
    </section>
  )
}
