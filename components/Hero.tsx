"use client"

import { useEffect, useRef } from "react"
import { gsap, useGSAP } from "@/lib/gsap"

// Five organic blob paths with identical command structure (M + 5C + Z)
// so GSAP can interpolate numerically between them
const BLOB_PATHS = [
  "M 250,80 C 380,50 490,110 510,235 C 530,360 455,460 330,475 C 205,490 85,420 70,305 C 55,190 110,100 210,78 C 228,73 240,82 250,80 Z",
  "M 265,72 C 402,48 495,118 505,248 C 515,378 435,462 308,474 C 181,486 72,408 64,292 C 56,176 118,96 222,73 C 242,67 255,74 265,72 Z",
  "M 242,84 C 372,46 488,108 512,238 C 536,368 458,468 328,480 C 198,492 72,418 60,298 C 48,178 116,102 218,82 C 230,78 238,86 242,84 Z",
  "M 258,76 C 394,52 492,122 508,252 C 524,382 442,464 314,476 C 186,488 68,412 62,294 C 56,176 120,98 226,74 C 244,69 250,78 258,76 Z",
  "M 248,88 C 376,58 486,116 510,242 C 534,368 454,462 326,476 C 198,490 74,420 66,304 C 58,188 112,104 212,84 C 228,79 240,90 248,88 Z",
]

// Satellite blob paths (solid dark shapes)
const SAT_BLOB_1 =
  "M 60,20 C 90,5 115,18 118,45 C 121,72 100,90 72,88 C 44,86 22,68 24,42 C 26,16 30,35 60,20 Z"
const SAT_BLOB_2 =
  "M 50,18 C 78,8 98,22 100,48 C 102,74 82,92 56,88 C 30,84 12,64 16,38 C 20,12 22,28 50,18 Z"

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null)
  const blobPathRef = useRef<SVGPathElement>(null)
  const sat1Ref = useRef<HTMLDivElement>(null)
  const sat2Ref = useRef<HTMLDivElement>(null)
  const sat3Ref = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  // Blob morph animation (free GSAP: interpolate numeric values in d attribute)
  useGSAP(() => {
    if (!blobPathRef.current) return

    let index = 0
    const morphTo = () => {
      index = (index + 1) % BLOB_PATHS.length
      gsap.to(blobPathRef.current, {
        attr: { d: BLOB_PATHS[index] },
        duration: 5,
        ease: "sine.inOut",
        onComplete: morphTo,
      })
    }
    morphTo()
  })

  // Satellite blob drift
  useGSAP(() => {
    if (!sat1Ref.current || !sat2Ref.current || !sat3Ref.current) return

    const driftLoop = (el: HTMLDivElement, xRange: number, yRange: number, dur: number) => {
      gsap.to(el, {
        x: gsap.utils.random(-xRange, xRange),
        y: gsap.utils.random(-yRange, yRange),
        duration: dur,
        ease: "sine.inOut",
        onComplete: () => driftLoop(el, xRange, yRange, dur),
      })
    }

    driftLoop(sat1Ref.current, 20, 28, 4.5)
    driftLoop(sat2Ref.current, 16, 22, 5.8)
    driftLoop(sat3Ref.current, 12, 18, 6.2)
  })

  // Autoplay video
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {})
    }
  }, [])

  return (
    <section
      id="hero"
      ref={sectionRef}
      data-navtheme="light"
      style={{
        position: "relative",
        width: "100%",
        height: "100vh",
        background: "#FFFFFF",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* SVG blob clip + video */}
      <div
        style={{
          position: "relative",
          width: "clamp(280px, 42vw, 500px)",
          height: "clamp(268px, 40vw, 480px)",
        }}
      >
        <svg
          viewBox="0 0 580 555"
          width="100%"
          height="100%"
          style={{ position: "absolute", inset: 0 }}
          aria-hidden="true"
        >
          <defs>
            <clipPath id="blobClip">
              <path
                ref={blobPathRef}
                d={BLOB_PATHS[0]}
              />
            </clipPath>
          </defs>

          {/* Video inside blob clip */}
          <foreignObject
            x="0"
            y="0"
            width="580"
            height="555"
            clipPath="url(#blobClip)"
          >
            <video
              ref={videoRef}
              muted
              autoPlay
              loop
              playsInline
              preload="none"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            >
              {/* Free Pexels sports video — replace src with your own if needed */}
              <source
                src="https://videos.pexels.com/video-files/3214218/3214218-hd_1280_720_24fps.mp4"
                type="video/mp4"
              />
            </video>
          </foreignObject>
        </svg>
      </div>

      {/* Satellite blob 1 — top right */}
      <div
        ref={sat1Ref}
        style={{
          position: "absolute",
          top: "14%",
          right: "12%",
          width: "clamp(72px, 8vw, 112px)",
          height: "clamp(72px, 8vw, 112px)",
        }}
      >
        <svg viewBox="0 0 140 110" width="100%" height="100%" aria-hidden="true">
          <path d={SAT_BLOB_1} fill="#1A1A1A" />
        </svg>
      </div>

      {/* Satellite blob 2 — bottom left */}
      <div
        ref={sat2Ref}
        style={{
          position: "absolute",
          bottom: "22%",
          left: "10%",
          width: "clamp(60px, 6.5vw, 95px)",
          height: "clamp(60px, 6.5vw, 95px)",
        }}
      >
        <svg viewBox="0 0 120 110" width="100%" height="100%" aria-hidden="true">
          <path d={SAT_BLOB_2} fill="#2A2A2A" />
        </svg>
      </div>

      {/* Satellite blob 3 — mid left */}
      <div
        ref={sat3Ref}
        style={{
          position: "absolute",
          top: "42%",
          left: "6%",
          width: "clamp(44px, 5vw, 70px)",
          height: "clamp(44px, 5vw, 70px)",
        }}
      >
        <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
          <ellipse cx="50" cy="50" rx="42" ry="38" fill="#1E1E1E" />
        </svg>
      </div>

      {/* Bottom left headline */}
      <div
        style={{
          position: "absolute",
          bottom: "48px",
          left: "40px",
        }}
      >
        <p
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "clamp(13px, 1.35vw, 18px)",
            fontWeight: 700,
            letterSpacing: "0.01em",
            textTransform: "uppercase",
            color: "#000000",
            lineHeight: 1.4,
          }}
        >
          WE OFFER CREATIVE DIRECTION
          <br />
          &amp; PRODUCTION FOR ATHLETICISM.
        </p>
      </div>

      {/* Bottom right scroll indicator */}
      <div
        style={{
          position: "absolute",
          bottom: "48px",
          right: "40px",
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
            opacity: 0.5,
          }}
        >
          SCROLL DOWN
        </span>
      </div>

      <style>{`
        @media (max-width: 767px) {
          [data-sat] { display: none; }
        }
      `}</style>
    </section>
  )
}
