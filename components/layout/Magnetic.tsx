"use client"

import { useEffect } from "react"

/**
 * Magnetic buttons: while a mouse is over an element marked data-magnetic, it leans toward the cursor and
 * springs back when the cursor leaves. One listener for the whole page (no per-button code); uses the
 * `translate` property only (the press squash uses `scale`, so the two never fight). Off on touch devices
 * and for reduced motion. The strengths are the --hv-mag-* variables (components/ui/hover-tuning.ts).
 */
type State = { x: number; y: number; tx: number; ty: number; raf: number }

export function Magnetic() {
  useEffect(() => {
    const fine = matchMedia("(hover: hover) and (pointer: fine)")
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    const states = new WeakMap<HTMLElement, State>()
    let active: HTMLElement | null = null

    const num = (name: string, fallback: number) => {
      const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name))
      return Number.isFinite(v) ? v : fallback
    }
    const stateOf = (el: HTMLElement) => {
      let s = states.get(el)
      if (!s) states.set(el, (s = { x: 0, y: 0, tx: 0, ty: 0, raf: 0 }))
      return s
    }
    const step = (el: HTMLElement) => {
      const s = stateOf(el)
      // a springy glide toward the target (a little slower going back)
      const k = s.tx === 0 && s.ty === 0 ? 0.14 : 0.22
      s.x += (s.tx - s.x) * k
      s.y += (s.ty - s.y) * k
      const resting = s.tx === 0 && s.ty === 0 && Math.abs(s.x) < 0.05 && Math.abs(s.y) < 0.05
      if (resting) {
        s.x = s.y = 0
        el.style.translate = ""
        s.raf = 0
        return
      }
      el.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`
      s.raf = requestAnimationFrame(() => step(el))
    }
    const kick = (el: HTMLElement) => {
      const s = stateOf(el)
      if (!s.raf) s.raf = requestAnimationFrame(() => step(el))
    }

    const onMove = (e: PointerEvent) => {
      if (!active || e.pointerType !== "mouse") return
      const r = active.getBoundingClientRect()
      const max = num("--hv-mag-max", 8)
      const clamp = (v: number) => Math.max(-max, Math.min(max, v))
      const s = stateOf(active)
      // measured from the button's resting middle (r includes the current lean, so take it back out)
      s.tx = clamp((e.clientX - (r.left + r.width / 2 - s.x)) * num("--hv-mag-x", 0.25))
      s.ty = clamp((e.clientY - (r.top + r.height / 2 - s.y)) * num("--hv-mag-y", 0.35))
      kick(active)
    }
    const release = (el: HTMLElement) => {
      const s = stateOf(el)
      s.tx = s.ty = 0
      kick(el)
    }
    const onOver = (e: PointerEvent) => {
      if (!fine.matches || reduced.matches || e.pointerType !== "mouse") return
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-magnetic]") ?? null
      if (el === active) return
      if (active) release(active)
      active = el
    }
    const onLeaveWindow = () => {
      if (active) release(active)
      active = null
    }

    document.addEventListener("pointerover", onOver, { passive: true })
    document.addEventListener("pointermove", onMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeaveWindow)
    return () => {
      document.removeEventListener("pointerover", onOver)
      document.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow)
      if (active) active.style.translate = ""
    }
  }, [])
  return null
}
