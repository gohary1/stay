export default function Footer() {
  return (
    <footer
      data-navtheme="dark"
      style={{
        background: "#000000",
        padding: "32px 40px",
        borderTop: "1px solid rgba(255,255,255,0.08)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <span
        style={{
          fontFamily: "var(--font-body)",
          fontSize: "11px",
          color: "rgba(255,255,255,0.4)",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          fontWeight: 500,
        }}
      >
        ©PODIUM 2025
      </span>
      <span
        style={{
          fontFamily: "var(--font-body)",
          fontSize: "11px",
          color: "rgba(255,255,255,0.4)",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          fontWeight: 500,
        }}
      >
        WEBSITE BY AG-Studios
      </span>
    </footer>
  )
}
