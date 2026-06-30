"use client"

import { useEffect, useRef } from "react"
import Image from "next/image"
import { gsap, ScrollTrigger } from "@/lib/gsap"

// Card image data — cinematic sports shots from Unsplash
const CARDS = [
  {
    src: "https://images.unsplash.com/photo-1571008887538-b36bb32f4571?auto=format&fit=crop&w=600&q=80",
    alt: "Runner on road",
    w: 280,
    h: 200,
  },
  {
    src: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=600&q=80",
    alt: "Athletic workout",
    w: 240,
    h: 180,
  },
  {
    src: "https://images.unsplash.com/photo-1519311965067-36d3e5f33d39?auto=format&fit=crop&w=600&q=80",
    alt: "Running cinematic",
    w: 320,
    h: 220,
  },
  {
    src: "https://images.unsplash.com/photo-1549060279-7e168fcee0c2?auto=format&fit=crop&w=600&q=80",
    alt: "Trail running",
    w: 260,
    h: 195,
  },
  {
    src: "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=600&q=80",
    alt: "Track athlete",
    w: 300,
    h: 210,
  },
  {
    src: "https://images.unsplash.com/photo-1484557985045-edf25e08da73?auto=format&fit=crop&w=600&q=80",
    alt: "Trail runner dramatic",
    w: 250,
    h: 185,
  },
  {
    src: "https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=600&q=80",
    alt: "Sports dark",
    w: 270,
    h: 200,
  },
  {
    src: "https://images.unsplash.com/photo-1604163546180-039a1781c0d2?auto=format&fit=crop&w=600&q=80",
    alt: "Athlete dramatic",
    w: 290,
    h: 215,
  },
]

export default function ShatterTransition() {
  const overlayRef = useRef<HTMLDivElement>(null)
  const bgRef = useRef<HTMLDivElement>(null)
  const lensRef = useRef<HTMLDivElement>(null)
  const cardsRef = useRef<HTMLDivElement[]>([])

  useEffect(() => {
    if (!overlayRef.current) return

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: "#hero",
        start: "bottom 80%",
        once: true,
        onEnter: () => {
          // Show overlay
          gsap.set(overlayRef.current, { display: "block" })

          // Scatter cards from center
          cardsRef.current.forEach((card) => {
            if (!card) return
            gsap.to(card, {
              x: gsap.utils.random(-520, 520),
              y: gsap.utils.random(-320, 320),
              rotation: gsap.utils.random(-28, 28),
              opacity: 1,
              duration: 1.2,
              ease: "power3.out",
            })
          })

          // BG transitions white → black
          gsap.to(bgRef.current, {
            opacity: 1,
            duration: 0.8,
            ease: "power2.inOut",
          })

          // Lens flare
          gsap.fromTo(
            lensRef.current,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.4,
              yoyo: true,
              repeat: 1,
              ease: "power1.inOut",
            }
          )

          // After scatter, fade overlay out to reveal WorkGallery
          gsap.to(overlayRef.current, {
            opacity: 0,
            duration: 0.6,
            delay: 1.5,
            ease: "power2.inOut",
            onComplete: () => {
              if (overlayRef.current) {
                overlayRef.current.style.display = "none"
                overlayRef.current.style.opacity = "1"
              }
            },
          })
        },
      })
    })

    return () => ctx.revert()
  }, [])

  return (
    /* Fixed overlay — zero height in document flow */
    <div
      ref={overlayRef}
      style={{
        display: "none",
        position: "fixed",
        inset: 0,
        zIndex: 90,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {/* Dark bg wash */}
      <div
        ref={bgRef}
        style={{
          position: "absolute",
          inset: 0,
          background: "#080808",
          opacity: 0,
        }}
      />

      {/* Lens flare — top right corner */}
      <div
        ref={lensRef}
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 100% 0%, rgba(255,255,255,0.95) 0%, transparent 60%)",
          opacity: 0,
          mixBlendMode: "screen",
        }}
      />

      {/* Scatter cards — start centered */}
      {CARDS.map((card, i) => (
        <div
          key={i}
          ref={(el) => {
            if (el) cardsRef.current[i] = el
          }}
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: `${card.w}px`,
            height: `${card.h}px`,
            marginLeft: `-${card.w / 2}px`,
            marginTop: `-${card.h / 2}px`,
            borderRadius: "4px",
            overflow: "hidden",
            opacity: 0,
          }}
        >
          <Image
            src={card.src}
            alt={card.alt}
            fill
            sizes="320px"
            style={{ objectFit: "cover" }}
            loading="lazy"
            unoptimized
          />
        </div>
      ))}
    </div>
  )
}
