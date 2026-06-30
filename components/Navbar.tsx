"use client"

import { useEffect, useRef, useState } from "react"

export default function Navbar() {
  const [isDark, setIsDark] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      const sections = document.querySelectorAll<HTMLElement>("[data-navtheme]")
      for (const section of sections) {
        const rect = section.getBoundingClientRect()
        if (rect.top <= 26 && rect.bottom > 26) {
          setIsDark(section.getAttribute("data-navtheme") === "dark")
          break
        }
      }
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const textColor = isDark ? "#ffffff" : "#000000"
  const bgColor = isDark ? "transparent" : "#ffffff"
  const borderColor = isDark
    ? "transparent"
    : "rgba(0,0,0,0.08)"

  return (
    <>
      <nav
        ref={navRef}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: "52px",
          zIndex: 100,
          background: bgColor,
          borderBottom: `1px solid ${borderColor}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 40px",
          transition: "background 0.4s ease, border-color 0.4s ease",
        }}
      >
        {/* Logo */}
        <a
          href="/"
          style={{
            textDecoration: "none",
            display: "flex",
            alignItems: "baseline",
            gap: "4px",
            color: textColor,
            transition: "color 0.4s ease",
          }}
        >
          <sup
            style={{
              fontSize: "10px",
              fontFamily: "var(--font-body)",
              fontWeight: 700,
              letterSpacing: "0.05em",
              lineHeight: 1,
              verticalAlign: "super",
            }}
          >
            75
          </sup>
          <span
            style={{
              fontSize: "18px",
              fontFamily: "var(--font-body)",
              fontWeight: 800,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            PODIUM
          </span>
        </a>

        {/* Desktop nav links */}
        <div
          style={{
            display: "flex",
            gap: "32px",
            alignItems: "center",
          }}
          className="desktop-nav"
        >
          {["WORK", "ABOUT", "CONTACT"].map((link) => (
            <a
              key={link}
              href={`#${link.toLowerCase()}`}
              className="nav-link"
              style={{ color: textColor, transition: "color 0.4s ease" }}
            >
              {link}
            </a>
          ))}
        </div>

        {/* Mobile hamburger */}
        <button
          className="mobile-hamburger"
          onClick={() => setMenuOpen(true)}
          style={{
            display: "none",
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "8px",
            flexDirection: "column",
            gap: "5px",
          }}
          aria-label="Open menu"
        >
          <span
            style={{
              display: "block",
              width: "22px",
              height: "1.5px",
              background: textColor,
              transition: "background 0.4s ease",
            }}
          />
          <span
            style={{
              display: "block",
              width: "22px",
              height: "1.5px",
              background: textColor,
              transition: "background 0.4s ease",
            }}
          />
        </button>
      </nav>

      {/* Mobile full-screen overlay menu */}
      {menuOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "#080808",
            zIndex: 200,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "40px",
          }}
        >
          <button
            onClick={() => setMenuOpen(false)}
            style={{
              position: "absolute",
              top: "20px",
              right: "20px",
              background: "none",
              border: "none",
              color: "#ffffff",
              fontSize: "24px",
              cursor: "pointer",
            }}
            aria-label="Close menu"
          >
            ✕
          </button>
          {["WORK", "ABOUT", "CONTACT"].map((link) => (
            <a
              key={link}
              href={`#${link.toLowerCase()}`}
              onClick={() => setMenuOpen(false)}
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(40px, 12vw, 72px)",
                fontWeight: 900,
                textTransform: "uppercase",
                color: "#ffffff",
                textDecoration: "none",
                letterSpacing: "-0.02em",
              }}
            >
              {link}
            </a>
          ))}
        </div>
      )}

      <style>{`
        @media (max-width: 767px) {
          .desktop-nav { display: none !important; }
          .mobile-hamburger { display: flex !important; }
        }
      `}</style>
    </>
  )
}
