const SERVICES = [
  "CREATIVE DIRECTION5",
  "VIDEO PRODUCTION",
  "POST-PRODUCTION",
  "PHOTOGRAPHY",
  "VFX",
]

const CLIENTS_CONTINUED = [
  "THE NORTH FACE",
  "SAUCONY",
  "GARMIN",
  "CIELE",
  "SHOKZ",
  "AUCLAIR",
  "ALTITUDE SPORTS",
  "LE BRAQUET",
]

const ATHLETES =
  "MATHIEU BLANCHARD,  CONNER MANTZ,  HELEN OBIRI,  TOM EVANS,  JAY DU TEMPLE,  " +
  "RENER GRACIE,  MARIANNE HOGAN,  SHEN JIASHENG,  KATIE SCHIDE,  LUCY BARTHOLOMEW,  " +
  "DAN GREEN,  SARA ALONSO,  DAKOTA POPEHN,  ADAM PETERMAN,  GERMAIN GRANGIER,  " +
  "BLANDINE L'HIRONDEL,  RUY HUEDA,  ARTHUR JOYEUX-BOUILLON,  JISUB KIM,  " +
  "YURI YOSHIZUMI,  ROSANNA BUCHHAUER,  JEAN-PHILIPPE THIBODEAU AND MANY MORE"

export default function AthletesRoster() {
  return (
    <section
      id="athletes"
      data-navtheme="light"
      style={{
        background: "#E5E5E5",
        width: "100%",
        padding: "80px 40px",
      }}
    >
      <div
        style={{
          maxWidth: "1440px",
          margin: "0 auto",
        }}
      >
        {/* Two-column header area */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "40px",
            marginBottom: "64px",
          }}
        >
          {/* Left: Services */}
          <div>
            <p
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "11px",
                fontWeight: 500,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "rgba(0,0,0,0.45)",
                marginBottom: "16px",
              }}
            >
              SERVICES
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {SERVICES.map((s) => (
                <li
                  key={s}
                  style={{
                    fontFamily: "var(--font-body)",
                    fontSize: "13px",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "#111111",
                    lineHeight: 2.2,
                  }}
                >
                  {s}
                </li>
              ))}
            </ul>
          </div>

          {/* Right: Clients continued */}
          <div>
            <p
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "11px",
                fontWeight: 500,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "rgba(0,0,0,0.45)",
                marginBottom: "16px",
              }}
            >
              CLIENTS
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {CLIENTS_CONTINUED.map((c) => (
                <li
                  key={c}
                  style={{
                    fontFamily: "var(--font-body)",
                    fontSize: "13px",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "#111111",
                    lineHeight: 2.2,
                  }}
                >
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Dense athlete name paragraph */}
        <div
          style={{
            borderTop: "1px solid rgba(0,0,0,0.12)",
            paddingTop: "40px",
          }}
        >
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "13px",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              color: "#111111",
              lineHeight: 1.8,
            }}
          >
            {ATHLETES}
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 767px) {
          #athletes [style*="grid-template-columns: 1fr 1fr"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  )
}
