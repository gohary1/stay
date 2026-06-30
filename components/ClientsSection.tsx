"use client"

import { useRef } from "react"
import { useGSAP, gsap } from "@/lib/gsap"

const CLIENTS = [
  "SALOMON",
  "ON RUNNING",
  "PUMA",
  "NIKE",
  "THE NORTH FACE",
  "SAUCONY",
  "GARMIN",
  "CIELE",
  "SHOKZ",
  "AUCLAIR",
  "ALTITUDE SPORTS",
  "LE BRAQUET",
]

const HEADLINE_LINES = [
  ["WE'VE", "WORKED", "WITH"],
  ["SPORTS", "BRANDS", "AND", "ATHLETES"],
  ["WORLDWIDE."],
]

// Grid intersection positions (percentage-based)
const GRID_MARKERS = [
  { top: "0%", left: "0%" },
  { top: "0%", left: "33.3%" },
  { top: "0%", left: "66.6%" },
  { top: "0%", right: "0%" },
  { top: "50%", left: "0%" },
  { top: "50%", left: "33.3%" },
  { top: "50%", left: "66.6%" },
  { top: "50%", right: "0%" },
  { top: "100%", left: "0%" },
  { top: "100%", left: "33.3%" },
  { top: "100%", left: "66.6%" },
  { top: "100%", right: "0%" },
]

export default function ClientsSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const linesRef = useRef<HTMLDivElement[]>([])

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

  return (
    <section
      id="clients"
      ref={sectionRef}
      data-navtheme="light"
      style={{
        position: "relative",
        background: "#FFFFFF",
        padding: "120px 40px",
        overflow: "hidden",
      }}
    >
      {/* Topographic contour SVG watermark */}
      <svg
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          opacity: 1,
        }}
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1440 900"
      >
        {/* Nested topo contour lines — each path is a slightly expanded ellipse */}
        {[80, 130, 180, 230, 280, 330, 380, 430, 480, 530, 580, 640].map(
          (r, i) => (
            <ellipse
              key={i}
              cx="720"
              cy="450"
              rx={r * 2.2}
              ry={r}
              fill="none"
              stroke="rgba(0,0,0,0.06)"
              strokeWidth="1"
            />
          )
        )}
        {/* Second cluster offset */}
        {[60, 110, 160, 210, 260, 310, 360].map((r, i) => (
          <ellipse
            key={`b${i}`}
            cx="200"
            cy="150"
            rx={r * 2}
            ry={r * 0.85}
            fill="none"
            stroke="rgba(0,0,0,0.05)"
            strokeWidth="1"
          />
        ))}
        {[60, 110, 160, 210, 260, 310].map((r, i) => (
          <ellipse
            key={`c${i}`}
            cx="1280"
            cy="780"
            rx={r * 2.4}
            ry={r * 0.9}
            fill="none"
            stroke="rgba(0,0,0,0.05)"
            strokeWidth="1"
          />
        ))}
      </svg>

      {/* Dashed grid overlay */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
        }}
      >
        {/* Vertical dashed lines at 33% and 66% */}
        {["33.3%", "66.6%"].map((pos) => (
          <div
            key={pos}
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: pos,
              width: "1px",
              borderLeft: "1px dashed rgba(0,0,0,0.12)",
            }}
          />
        ))}
        {/* Horizontal dashed line at midpoint */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "50%",
            height: "1px",
            borderTop: "1px dashed rgba(0,0,0,0.12)",
          }}
        />
        {/* Grid intersection markers */}
        {GRID_MARKERS.map((pos, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              width: "8px",
              height: "8px",
              border: "1px solid rgba(0,0,0,0.15)",
              top: pos.top,
              left: "left" in pos ? pos.left : undefined,
              right: "right" in pos ? pos.right : undefined,
              transform: "translate(-50%, -50%)",
            }}
          />
        ))}
      </div>

      <div
        style={{
          maxWidth: "1440px",
          margin: "0 auto",
          position: "relative",
          zIndex: 1,
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto",
            gap: "40px",
            alignItems: "start",
          }}
        >
          {/* Left: Full-bleed justified headline */}
          <div>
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
                  fontSize: "clamp(40px, 8vw, 122px)",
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

          {/* Right: Gray client panel */}
          <div
            style={{
              background: "#E8E8E8",
              padding: "32px",
              minWidth: "220px",
              maxWidth: "280px",
              flexShrink: 0,
              alignSelf: "start",
              marginTop: "8px",
            }}
          >
            <p
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "11px",
                fontWeight: 500,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "rgba(0,0,0,0.45)",
                marginBottom: "16px",
              }}
            >
              CLIENTS
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {CLIENTS.map((client) => (
                <li
                  key={client}
                  style={{
                    fontFamily: "var(--font-body)",
                    fontSize: "13px",
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: "#111111",
                    lineHeight: 2,
                  }}
                >
                  {client}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 1023px) {
          #clients [style*="grid-template-columns"] {
            grid-template-columns: 1fr !important;
          }
          #clients [style*="minWidth: 220px"] {
            max-width: 100% !important;
            width: 100% !important;
          }
        }
        @media (max-width: 767px) {
          #clients .headline-line span {
            font-size: 9.5vw !important;
          }
        }
      `}</style>
    </section>
  )
}
