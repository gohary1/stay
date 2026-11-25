"use client"

import { motion, useReducedMotion } from "framer-motion"
import type { ReactNode } from "react"

/**
 * The one scroll animation for the first draft: a soft fade + slide-up, once.
 * Every section wraps its blocks in <Reveal>, so the real animation direction
 * can be changed here in one place later (or replaced with GSAP via `data-anim`).
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as = "div",
  anim,
}: {
  children: ReactNode
  className?: string
  delay?: number
  as?: "div" | "section" | "li" | "article"
  /** free-form hook name for future animation work, e.g. "hero-title" */
  anim?: string
}) {
  const reduce = useReducedMotion()
  const Tag = motion[as]

  return (
    <Tag
      className={className}
      data-anim={anim}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </Tag>
  )
}
