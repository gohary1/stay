"use client"

import { useRef, useLayoutEffect } from "react"
import { gsap, ScrollTrigger } from "@/lib/gsap"

interface HorizontalGalleryProps {
  children: React.ReactNode
  className?: string
  /** Speed multiplier — 1 is one viewport-width per scroll-height */
  speed?: number
}

export default function HorizontalGallery({
  children,
  className = "",
  speed = 1
}: HorizontalGalleryProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const track = trackRef.current
    const container = containerRef.current
    if (!track || !container) return

    const ctx = gsap.context(() => {
      const totalWidth = track.scrollWidth - track.offsetWidth

      gsap.to(track, {
        x: () => -totalWidth * speed,
        ease: "none",
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: () => `+=${totalWidth * speed}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true
        }
      })
    }, container)

    return () => ctx.revert()
  }, [speed])

  return (
    <div ref={containerRef} className={`overflow-hidden ${className}`}>
      <div ref={trackRef} className="flex will-change-transform">
        {children}
      </div>
    </div>
  )
}
