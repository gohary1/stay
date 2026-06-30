"use client"

import { useRef, useLayoutEffect } from "react"
import { gsap } from "@/lib/gsap"
import { prefersReducedMotion } from "@/lib/utils"
import { cn } from "@/lib/utils"

interface CharacterRevealProps {
  text: string
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span"
  className?: string
  delay?: number
  stagger?: number
  duration?: number
  /** ScrollTrigger start — if omitted, plays immediately on mount */
  scrollStart?: string
}

export default function CharacterReveal({
  text,
  as: Tag = "p",
  className,
  delay = 0,
  stagger = 0.03,
  duration = 0.6,
  scrollStart
}: CharacterRevealProps) {
  const containerRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const el = containerRef.current
    if (!el) return

    const chars = el.querySelectorAll<HTMLSpanElement>("[data-char]")

    const ctx = gsap.context(() => {
      gsap.from(chars, {
        opacity: 0,
        y: "0.4em",
        duration,
        delay,
        stagger,
        ease: "power3.out",
        ...(scrollStart
          ? {
              scrollTrigger: {
                trigger: el,
                start: scrollStart,
                toggleActions: "play none none reverse"
              }
            }
          : {})
      })
    }, el)

    return () => ctx.revert()
  }, [text, delay, stagger, duration, scrollStart])

  const words = text.split(" ")

  return (
    // @ts-expect-error — dynamic tag
    <Tag ref={containerRef} className={cn("overflow-hidden", className)} aria-label={text}>
      {words.map((word, wi) => (
        <span key={wi} className="inline-block whitespace-nowrap mr-[0.25em]">
          {word.split("").map((char, ci) => (
            <span
              key={ci}
              data-char
              className="inline-block"
              aria-hidden="true"
            >
              {char}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  )
}
