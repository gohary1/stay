"use client"

import { useRef } from "react"
import Image from "next/image"
import { useGSAP, gsap, Draggable } from "@/lib/gsap"

// Full-bleed justified headline — each line is an array of words
// rendered with flexbox space-between so they touch both edges precisely
const HEADLINE_LINES = [
  ["WE", "HELP", "SPORTS", "BRANDS", "TELL", "STORIES"],
  ["THROUGH", "FIELDWORK,", "NARRATIVE,"],
  ["AND", "CREATIVE", "RESEARCH,", "WITH", "DEEP"],
  ["PRODUCTION", "EXPERTISE."],
]

const BTS_PHOTOS = [
  {
    src: "https://images.unsplash.com/photo-1492538368677-f6e0afe31dcc?auto=format&fit=crop&w=500&q=80",
    alt: "Camera operator on location",
  },
  {
    src: "https://images.unsplash.com/photo-1524253482453-3fed8d2fe12b?auto=format&fit=crop&w=500&q=80",
    alt: "Film crew outdoor sports",
  },
  {
    src: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=500&q=80",
    alt: "Production behind the scenes",
  },
  {
    src: "https://images.unsplash.com/photo-1601506521937-0121a7fc2a6b?auto=format&fit=crop&w=500&q=80",
    alt: "Sports production crew",
  },
  {
    src: "https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=500&q=80",
    alt: "Behind the camera athlete",
  },
  {
    src: "https://images.unsplash.com/photo-1512236258305-32fb110fdb01?auto=format&fit=crop&w=500&q=80",
    alt: "Film set outdoor",
  },
]

export default function Manifesto() {
  const sectionRef = useRef<HTMLElement>(null)
  const linesRef = useRef<HTMLDivElement[]>([])
  const stripRef = useRef<HTMLDivElement>(null)
  const stripContainerRef = useRef<HTMLDivElement>(null)

  // Staggered line reveal on scroll
  useGSAP(() => {
    const lines = linesRef.current.filter(Boolean)
    if (!lines.length) return

    gsap.from(lines, {
      scrollTrigger: {
        trigger: sectionRef.current,
        start: "top 70%",
      },
      y: 70,
      opacity: 0,
      stagger: 0.14,
      duration: 1.0,
      ease: "power3.out",
    })
  })

  // Draggable photo strip
  useGSAP(() => {
    if (!stripRef.current || !stripContainerRef.current) return

    Draggable.create(stripRef.current, {
      type: "x",
      bounds: stripContainerRef.current,
      edgeResistance: 0.65,
    })
  })

  return (
    <section
      id="manifesto"
      ref={sectionRef}
      data-navtheme="light"
      style={{
        position: "relative",
        background: "#FFFFFF",
        padding: "120px 40px",
        overflow: "hidden",
      }}
    >
      <div style={{ maxWidth: "1440px", margin: "0 auto" }}>
        {/* Eyebrow label */}
        <p
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "11px",
            fontWeight: 500,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "rgba(0,0,0,0.45)",
            marginBottom: "48px",
          }}
        >
          AVAILABLE WORLDWIDE
        </p>

        {/* Full-bleed justified display headline */}
        <div
          style={{
            width: "100%",
            marginBottom: "72px",
          }}
        >
          {HEADLINE_LINES.map((words, lineIdx) => (
            <div
              key={lineIdx}
              ref={(el) => { if (el) linesRef.current[lineIdx] = el }}
              style={{
                display: "flex",
                justifyContent: words.length === 1 ? "flex-start" : "space-between",
                alignItems: "baseline",
                width: "100%",
                fontFamily: "var(--font-display)",
                fontWeight: 900,
                fontSize: "clamp(40px, 7.8vw, 120px)",
                lineHeight: 0.92,
                letterSpacing: "-0.02em",
                textTransform: "uppercase",
                color: "#000000",
                marginBottom: lineIdx < HEADLINE_LINES.length - 1 ? "0.04em" : 0,
              }}
            >
              {words.map((word, wi) => (
                <span key={wi}>{word}</span>
              ))}
            </div>
          ))}
        </div>

        {/* Behind the scenes label + progress bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "11px",
              fontWeight: 500,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: "#000000",
            }}
          >
            BEHIND THE SCENES
          </span>
          <div
            style={{
              width: "80px",
              height: "3px",
              background: "#000000",
              flexShrink: 0,
            }}
          />
        </div>

        {/* Horizontal drag-to-scroll photo strip */}
        <div
          ref={stripContainerRef}
          style={{
            overflow: "hidden",
            width: "100%",
            cursor: "grab",
            userSelect: "none",
          }}
        >
          <div
            ref={stripRef}
            style={{
              display: "flex",
              gap: "16px",
              width: "max-content",
              padding: "4px 0 12px",
            }}
          >
            {BTS_PHOTOS.map((photo, i) => (
              <div
                key={i}
                style={{
                  flexShrink: 0,
                  width: "293px",
                  height: "220px",
                  borderRadius: "4px",
                  overflow: "hidden",
                  position: "relative",
                }}
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="293px"
                  style={{ objectFit: "cover" }}
                  loading="lazy"
                  unoptimized
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 767px) {
          #manifesto .headline-line {
            font-size: 9.5vw !important;
            justify-content: flex-start !important;
            gap: 0.35em;
            flex-wrap: wrap;
          }
        }
      `}</style>
    </section>
  )
}
