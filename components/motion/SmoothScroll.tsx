"use client"

import { ReactLenis } from "lenis/react"
import type { ReactNode } from "react"

/**
 * Lenis smooth scroll for the whole site.
 * `anchors` makes in-page links (#visit, #matcha …) glide instead of jump;
 * the offset keeps targets clear of the sticky menu category bar.
 *
 * Animation hook: GSAP ScrollTrigger can be synced here later with
 *   lenis.on("scroll", ScrollTrigger.update)  (see lib/gsap.ts)
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis root options={{ lerp: 0.12, anchors: { offset: -88 }, autoRaf: true }}>
      {children}
    </ReactLenis>
  )
}
