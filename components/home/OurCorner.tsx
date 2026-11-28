"use client"

import { useEffect, useRef } from "react"
import { ourCorner } from "@/content/home"
import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/Typography"
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder"
import { Reveal } from "@/components/motion/Reveal"
import { CornerPour } from "./CornerPour"

/** Where the two arch photos sit: back on the cream page, or still on the roast stage. */
const PHOTOS_ON: "cream" | "roast" = "cream"

const archClass = {
  "arch-top": "rounded-t-full rounded-b-[40px]",
  "arch-bottom": "rounded-b-full rounded-t-[40px]",
}

/** Scroll progress (0–1 through the pinned stage) at which each step lights up. */
const LIGHT_AT = [0.06, 0.28, 0.5, 0.72]
/** The camera push-in finishes when the last step lights. */
const PUSH_END = 0.78

/**
 * "our corner": a roast stage with the 3D pour centre stage and the four v60 steps around it.
 * Desktop + tablet (≥768px, motion allowed): the stage is sticky inside a 250vh track (pure CSS, see globals.css),
 * and as you scroll through it the steps light up 01→04 and the camera pushes in a little.
 * Phones and reduced motion: no pinning, every step shown (phones fade each one in once).
 */
export function OurCorner() {
  const track = useRef<HTMLDivElement>(null)
  const stepEls = useRef<(HTMLDivElement | null)[]>([])
  const push = useRef(0)

  useEffect(() => {
    const pinned = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)")
    let raf = 0

    const update = () => {
      raf = 0
      const el = track.current
      if (!el) return
      let p = 1
      if (pinned.matches) {
        const r = el.getBoundingClientRect()
        const span = r.height - window.innerHeight
        p = span > 0 ? Math.min(Math.max(-r.top / span, 0), 1) : 1
        push.current = Math.min(p / PUSH_END, 1)
      } else {
        push.current = 0
      }
      stepEls.current.forEach((step, i) => step?.toggleAttribute("data-lit", p >= LIGHT_AT[i]))
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    pinned.addEventListener("change", schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      pinned.removeEventListener("change", schedule)
    }
  }, [])

  return (
    <section id="corner" aria-labelledby="corner-title" className="corner" data-photos={PHOTOS_ON} data-anim="our-corner">
      <div className="corner-band">
        <div ref={track} className="corner-track">
          <div className="corner-stage">
            <header className="corner-head">
              <Label className="text-cream/60">{ourCorner.label}</Label>
              <h2 id="corner-title" className="corner-title">
                {ourCorner.title}
              </h2>
              <p className="corner-sub">{ourCorner.subline}</p>
            </header>

            <div className="corner-grid">
              <CornerPour push={push} />

              <ol className="corner-steps">
                {ourCorner.steps.map((step, i) => (
                  <Reveal as="li" key={step.title} className="corner-steps__item" anim="corner-step">
                    <div
                      ref={(el) => {
                        stepEls.current[i] = el
                      }}
                      className="corner-step"
                    >
                      <span className="corner-step__num">{String(i + 1).padStart(2, "0")}</span>
                      <h3 className="corner-step__title">{step.title}</h3>
                      <p className="corner-step__line">{step.line}</p>
                    </div>
                  </Reveal>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {PHOTOS_ON === "roast" && <CornerPhotos />}
      </div>

      {PHOTOS_ON === "cream" && <CornerPhotos />}
    </section>
  )
}

/** Arch photo · paragraph · arch photo (placeholders until the real photos arrive). */
function CornerPhotos() {
  const [left, right] = ourCorner.images
  return (
    <div className="corner-photos">
      {[left, right].map((img, i) => (
        <Reveal key={img.src} delay={i * 0.08} anim="corner-image" className={i === 0 ? "corner-photos__a" : "corner-photos__b"}>
          <ImagePlaceholder
            label={img.placeholder}
            src={img.src}
            alt={img.alt}
            className={cn("aspect-[3/4] w-full", archClass[img.shape])}
          />
        </Reveal>
      ))}
      <Reveal className="corner-photos__text" delay={0.04}>
        <p className="corner-photos__p">{ourCorner.side}</p>
      </Reveal>
    </div>
  )
}
