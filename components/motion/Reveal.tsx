"use client"

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

/**
 * The one scroll animation for the first draft: a soft fade + slide-up, once.
 * Every section wraps its blocks in <Reveal>, so the real animation direction
 * can be changed here in one place later (or replaced with GSAP via `data-anim`).
 *
 * CSS does the motion (the "reveal" block in app/globals.css: opacity + transform only);
 * this only adds `is-in` when the block scrolls into view. One shared IntersectionObserver
 * for every block on the page. Reduced motion, or no JavaScript: shown straight away (CSS).
 */
let io: IntersectionObserver | null = null
function observe(el: Element) {
  io ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        e.target.classList.add("is-in")
        io?.unobserve(e.target) // once
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  )
  io.observe(el)
  return () => io?.unobserve(el)
}

export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
  anim,
  distance,
  duration,
  ease,
}: {
  children: ReactNode
  className?: string
  /** seconds */
  delay?: number
  as?: "div" | "section" | "li" | "article"
  /** free-form hook name for future animation work, e.g. "hero-title" */
  anim?: string
  /** how far it rises, px (default 24) */
  distance?: number
  /** seconds (default 0.7) */
  duration?: number
  /** CSS easing (default: the soft ease-out cubic-bezier(.22, 1, .36, 1)) */
  ease?: string
}) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => (ref.current ? observe(ref.current) : undefined), [])

  const style = {
    ...(delay ? { "--reveal-delay": `${delay}s` } : null),
    ...(distance != null ? { "--reveal-y": `${distance}px` } : null),
    ...(duration != null ? { "--reveal-dur": `${duration}s` } : null),
    ...(ease ? { "--reveal-ease": ease } : null),
  } as CSSProperties

  return (
    // ref typed loosely: the tag varies (div / section / li / article)
    <Tag ref={ref as never} className={className} data-anim={anim} data-reveal="" style={style}>
      {children}
    </Tag>
  )
}
