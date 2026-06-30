// Central GSAP registration — import this once in layout.tsx
// Never register plugins in individual components

import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ScrollToPlugin } from "gsap/ScrollToPlugin"
import { Draggable } from "gsap/Draggable"

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, Draggable)

// Connect Lenis to GSAP ticker — import SmoothScroll first
export const initGSAP = () => {
  gsap.ticker.lagSmoothing(0)
  ScrollTrigger.config({ limitCallbacks: true })
}

export { gsap, ScrollTrigger, Draggable }
