"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import type { Review } from "@/lib/types"
import { reviewsDefaults, reviewsVars } from "./reviews-tuning"

// DEV ONLY: the "reviews" group for the shared tuning panel (?tune=reviews)
const loadReviewsTune = process.env.NODE_ENV === "development" ? () => import("./dev/reviews-tune") : null

const REDUCED = "(prefers-reduced-motion: reduce)"
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED)
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}
const getReduced = () => window.matchMedia(REDUCED).matches

function Card({ review }: { review: Review }) {
  return (
    <li className="review-card">
      <p className="review-card__stars" role="img" aria-label={`${review.stars} out of 5 stars`}>
        {"★".repeat(review.stars) + "☆".repeat(5 - review.stars)}
      </p>
      <blockquote className="review-card__quote">
        <p>{review.quote}</p>
      </blockquote>
      <p className="review-card__who">{review.name}</p>
    </li>
  )
}

/** One set of cards. `hidden` = a duplicate for the endless loop: invisible to screen readers and the keyboard. */
function CardSet({ items, hidden }: { items: Review[]; hidden?: boolean }) {
  return (
    <ul className="reviews__set" aria-hidden={hidden || undefined} inert={hidden || undefined}>
      {items.map((r) => (
        <Card key={r.name + r.quote} review={r} />
      ))}
    </ul>
  )
}

/**
 * The two drifting rows. Each track holds two identical sets and slides exactly one set's width, so the
 * loop is seamless. Screen readers get the first set of the top row only; everything else is a copy.
 * Pauses on keyboard focus (CSS) and while off screen (here). Reduced motion: one still row you scroll sideways.
 */
export function ReviewRows({ reviews }: { reviews: Review[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false)
  const reversed = [...reviews].reverse()

  // pause both rows while the band is off screen
  useEffect(() => {
    const el = ref.current
    if (!el || !("IntersectionObserver" in window)) return
    const io = new IntersectionObserver(([entry]) => el.toggleAttribute("data-offscreen", !entry.isIntersecting), {
      rootMargin: "400px 0px",
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // dev + ?tune=reviews: let the panel drive the CSS variables
  useEffect(() => {
    if (!loadReviewsTune || !new URLSearchParams(window.location.search).has("tune")) return
    let off: (() => void) | undefined
    let gone = false
    loadReviewsTune().then((m) => {
      if (gone) return
      off = m.registerReviewsTuning({
        set: (values) => {
          const el = ref.current
          if (el) for (const [k, v] of Object.entries(reviewsVars(values))) el.style.setProperty(k, v)
        },
      })
    })
    return () => {
      gone = true
      off?.()
    }
  }, [])

  return (
    <div ref={ref} className="reviews__rows" style={reviewsVars(reviewsDefaults)}>
      {/* the only row screen readers hear; with reduced motion it becomes a sideways scroller */}
      <div
        className="reviews__row"
        role={reduced ? "region" : undefined}
        aria-label={reduced ? "reviews, scroll sideways for more" : undefined}
        tabIndex={reduced ? 0 : undefined}
      >
        <div className="reviews__track reviews__track--a">
          <CardSet items={reviews} />
          <CardSet items={reviews} hidden />
        </div>
      </div>
      <div className="reviews__row reviews__row--b" aria-hidden="true" inert>
        <div className="reviews__track reviews__track--b">
          <CardSet items={reversed} />
          <CardSet items={reversed} />
        </div>
      </div>
    </div>
  )
}
