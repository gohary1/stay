import type { ReactNode } from "react"
import { Reveal } from "@/components/motion/Reveal"

/** The house mark + wordmark rise 12px and fade in once, when the footer scrolls into view ("soft landing" ease from lib/easing.ts). */
export function FooterEntrance({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Reveal className={className} distance={12} duration={0.6} ease="cubic-bezier(0.16, 1, 0.3, 1)">
      {children}
    </Reveal>
  )
}
