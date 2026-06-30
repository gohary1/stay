"use client"

import { useRef, useLayoutEffect } from "react"
import { gsap, ScrollTrigger } from "@/lib/gsap"
import { cn } from "@/lib/utils"

export interface TimelineItem {
  year: string
  title: string
  desc: string
  side?: "left" | "right"
}

interface PinnedTimelineProps {
  items: TimelineItem[]
  className?: string
}

export default function PinnedTimeline({ items, className }: PinnedTimelineProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const itemsRef = useRef<HTMLDivElement[]>([])

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section || items.length === 0) return

    const ctx = gsap.context(() => {
      itemsRef.current.forEach((el, i) => {
        if (!el) return
        gsap.from(el, {
          opacity: 0,
          y: 40,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 80%",
            toggleActions: "play none none reverse"
          }
        })
      })
    }, section)

    return () => ctx.revert()
  }, [items])

  return (
    <section ref={sectionRef} className={cn("relative py-32 px-6", className)}>
      {/* Centre line */}
      <div className="absolute left-1/2 top-0 bottom-0 w-px bg-current opacity-10 -translate-x-1/2" />

      <div className="max-w-4xl mx-auto space-y-24">
        {items.map((item, i) => (
          <div
            key={i}
            ref={el => { if (el) itemsRef.current[i] = el }}
            className={cn(
              "relative flex gap-12 items-start",
              item.side === "right" ? "flex-row-reverse" : "flex-row"
            )}
          >
            {/* Dot */}
            <div className="absolute left-1/2 top-2 w-3 h-3 rounded-full bg-current -translate-x-1/2 opacity-60" />

            {/* Content */}
            <div className={cn("w-1/2", item.side === "right" ? "text-left pl-8" : "text-right pr-8")}>
              <span className="block text-xs tracking-[0.3em] uppercase opacity-40 mb-2 font-ui">
                {item.year}
              </span>
              <h3 className="font-display text-2xl mb-3">{item.title}</h3>
              <p className="text-sm leading-relaxed opacity-60 font-body">{item.desc}</p>
            </div>

            {/* Spacer */}
            <div className="w-1/2" />
          </div>
        ))}
      </div>
    </section>
  )
}
