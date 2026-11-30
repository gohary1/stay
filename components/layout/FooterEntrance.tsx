"use client"

import { motion, useReducedMotion } from "framer-motion"
import type { ReactNode } from "react"
// "soft landing" from lib/easing.ts, as numbers for framer-motion
const softLanding = [0.16, 1, 0.3, 1] as const

/** The house mark + wordmark rise 12px and fade in once, when the footer scrolls into view. */
export function FooterEntrance({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.6, ease: softLanding }}
    >
      {children}
    </motion.div>
  )
}
