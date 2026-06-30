"use client"

import { useRef, useState, useCallback } from "react"
import Image from "next/image"
import { useGSAP, gsap } from "@/lib/gsap"

// Each card: absolute position within the section, slight rotation, specific size
const CARDS = [
  {
    src: "https://images.unsplash.com/photo-1571008887538-b36bb32f4571?auto=format&fit=crop&w=700&q=80",
    alt: "Runner on road — 2023",
    title: "RUN SERIES",
    cat: "VIDEO",
    year: "2023",
    w: 320,
    h: 220,
    top: "8%",
    left: "4%",
    rot: -4,
  },
  {
    src: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=700&q=80",
    alt: "Athletic workout",
    title: "STRENGTH CAMPAIGN",
    cat: "PHOTOGRAPHY",
    year: "2023",
    w: 260,
    h: 195,
    top: "6%",
    left: "36%",
    rot: 3,
  },
  {
    src: "https://images.unsplash.com/photo-1519311965067-36d3e5f33d39?auto=format&fit=crop&w=700&q=80",
    alt: "Running cinematic",
    title: "ULTRAMARATHON FILM",
    cat: "FILM",
    year: "2024",
    w: 300,
    h: 210,
    top: "5%",
    right: "3%",
    rot: -2,
  },
  {
    src: "https://images.unsplash.com/photo-1549060279-7e168fcee0c2?auto=format&fit=crop&w=700&q=80",
    alt: "Trail running dark",
    title: "TRAIL COLLECTION",
    cat: "VIDEO",
    year: "2024",
    w: 280,
    h: 200,
    top: "44%",
    left: "8%",
    rot: 5,
  },
  {
    src: "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=700&q=80",
    alt: "Track athlete",
    title: "SPRINT IDENTITY",
    cat: "CREATIVE DIRECTION",
    year: "2022",
    w: 310,
    h: 215,
    top: "40%",
    left: "38%",
    rot: -3,
  },
  {
    src: "https://images.unsplash.com/photo-1484557985045-edf25e08da73?auto=format&fit=crop&w=700&q=80",
    alt: "Trail runner dramatic",
    title: "MOUNTAIN CAMPAIGN",
    cat: "PHOTOGRAPHY",
    year: "2024",
    w: 270,
    h: 190,
    top: "46%",
    right: "4%",
    rot: 4,
  },
  {
    src: "https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=700&q=80",
    alt: "Sports dark dramatic",
    title: "DARK ENERGY",
    cat: "VFX",
    year: "2023",
    w: 240,
    h: 185,
    top: "26%",
    left: "22%",
    rot: -6,
  },
  {
    src: "https://images.unsplash.com/photo-1604163546180-039a1781c0d2?auto=format&fit=crop&w=700&q=80",
    alt: "Athlete dramatic light",
    title: "ATHLETE PORTRAIT",
    cat: "PHOTOGRAPHY",
    year: "2022",
    w: 255,
    h: 195,
    top: "24%",
    right: "18%",
    rot: 3,
  },
]

export default function WorkGallery() {
  const [listView, setListView] = useState(false)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])

  const handleMouseEnter = useCallback((i: number) => {
    const el = cardRefs.current[i]
    if (el) gsap.to(el, { scale: 1.04, zIndex: 10, duration: 0.3, ease: "power2.out" })
  }, [])

  const handleMouseLeave = useCallback((i: number) => {
    const el = cardRefs.current[i]
    if (el) gsap.to(el, { scale: 1.0, zIndex: 1, duration: 0.3, ease: "power2.out" })
  }, [])

  useGSAP(() => {
    const cards = cardRefs.current.filter(Boolean)
    gsap.from(cards, {
      scrollTrigger: {
        trigger: "#work",
        start: "top 85%",
      },
      opacity: 0,
      scale: 0.9,
      duration: 0.8,
      stagger: 0.08,
      ease: "power3.out",
    })
  })

  return (
    <section
      id="work"
      data-navtheme="dark"
      style={{
        position: "relative",
        width: "100%",
        minHeight: "100vh",
        background: "#080808",
        overflow: "hidden",
      }}
    >
      {!listView ? (
        /* FLOATING CARD LAYOUT */
        <>
          <div
            style={{
              position: "relative",
              width: "100%",
              height: "100vh",
              minHeight: "640px",
            }}
          >
            {CARDS.map((card, i) => (
              <div
                key={i}
                ref={(el) => { cardRefs.current[i] = el }}
                onMouseEnter={() => handleMouseEnter(i)}
                onMouseLeave={() => handleMouseLeave(i)}
                style={{
                  position: "absolute",
                  width: `${card.w}px`,
                  height: `${card.h}px`,
                  top: card.top,
                  left: "left" in card ? card.left : undefined,
                  right: "right" in card ? card.right : undefined,
                  borderRadius: "4px",
                  overflow: "hidden",
                  transform: `rotate(${card.rot}deg)`,
                  transformOrigin: "center center",
                  cursor: "pointer",
                  zIndex: 1,
                  willChange: "transform",
                }}
              >
                <Image
                  src={card.src}
                  alt={card.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 320px"
                  style={{ objectFit: "cover" }}
                  loading="lazy"
                  unoptimized
                />
              </div>
            ))}
          </div>

          {/* List view toggle */}
          <div
            style={{
              position: "absolute",
              bottom: "40px",
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              cursor: "pointer",
            }}
            onClick={() => setListView(true)}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <span style={{ display: "block", width: "18px", height: "1px", background: "rgba(255,255,255,0.6)" }} />
              <span style={{ display: "block", width: "18px", height: "1px", background: "rgba(255,255,255,0.6)" }} />
            </div>
            <span
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "11px",
                fontWeight: 500,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "rgba(255,255,255,0.6)",
              }}
            >
              LIST VIEW
            </span>
          </div>
        </>
      ) : (
        /* LIST VIEW LAYOUT */
        <div
          style={{
            padding: "80px 40px 40px",
            maxWidth: "1440px",
            margin: "0 auto",
          }}
        >
          {/* Back to grid */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginBottom: "48px",
              cursor: "pointer",
            }}
            onClick={() => setListView(false)}
          >
            <span
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "11px",
                fontWeight: 500,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "rgba(255,255,255,0.6)",
              }}
            >
              ← GRID VIEW
            </span>
          </div>

          {/* List rows */}
          {CARDS.map((card, i) => (
            <div
              key={i}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 140px 80px",
                alignItems: "center",
                padding: "20px 0",
                borderBottom: "1px solid rgba(255,255,255,0.1)",
                gap: "24px",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "clamp(18px, 2.5vw, 32px)",
                  fontWeight: 900,
                  textTransform: "uppercase",
                  color: "#ffffff",
                  letterSpacing: "-0.01em",
                }}
              >
                {card.title}
              </span>
              <span
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: "11px",
                  fontWeight: 500,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "rgba(255,255,255,0.45)",
                }}
              >
                {card.cat}
              </span>
              <span
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: "11px",
                  fontWeight: 500,
                  letterSpacing: "0.1em",
                  color: "rgba(255,255,255,0.45)",
                  textAlign: "right",
                }}
              >
                {card.year}
              </span>
            </div>
          ))}
        </div>
      )}

      <style>{`
        @media (max-width: 767px) {
          #work [style*="position: absolute"] {
            position: relative !important;
            width: 100% !important;
            height: 220px !important;
            top: auto !important;
            left: auto !important;
            right: auto !important;
            transform: none !important;
            margin-bottom: 12px;
            border-radius: 4px;
          }
        }
      `}</style>
    </section>
  )
}
